"""Small sculpting kit: signed distance shapes, a surface-nets mesher and mesh packing. Units are metres, y is up."""
import gzip, json, struct
import numpy as np
np.seterr(all="ignore")  # Accelerate raises harmless matmul warnings on Apple silicon

def V(*a): return np.array(a, float)
def nrm(a): return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
def ln(p): return np.sqrt((p * p).sum(-1))
def ss(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return a + (b - a) * t
def smin(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)
def ell(p, c, r):
    q = p - V(*c); r = V(*r); k0 = ln(q / r); k1 = ln(q / (r * r)); return k0 * (k0 - 1) / np.maximum(k1, 1e-9)
def along(p, a, b):
    a, b = V(*a), V(*b); d = b - a; return ((p - a) @ d) / (d @ d)
def cone(p, a, b, ra, rb):
    t = np.clip(along(p, a, b), 0, 1); a, b = V(*a), V(*b)
    return ln(p - a - t[..., None] * (b - a)) - mix(ra, rb, t)
def box(p, h, r):
    q = np.abs(p) - (V(*h) - r); return ln(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - r
def table(p, rows, n=2.3, grow=0.):
    """A body lofted through elliptical sections: rows of (y, half width, half depth, centre z)."""
    T = np.array(rows, float); y = p[..., 1]
    # smooth interpolation between sections
    def I(k):
        i = np.clip(np.searchsorted(T[:, 0], y) - 1, 0, len(T) - 2); t = np.clip((y - T[i, 0]) / (T[i + 1, 0] - T[i, 0]), 0, 1)
        m = np.gradient(T[:, k], T[:, 0]); h = T[i + 1, 0] - T[i, 0]; t2, t3 = t * t, t * t * t
        return (2*t3-3*t2+1)*T[i, k] + (t3-2*t2+t)*h*m[i] + (-2*t3+3*t2)*T[i+1, k] + (t3-t2)*h*m[i+1]
    a, b, c = I(1) + grow, I(2) + grow, I(3)
    k = (np.abs(p[..., 0] / a) ** n + np.abs((p[..., 2] - c) / b) ** n) ** (1 / n)
    d = (k - 1) * np.minimum(a, b)
    return smax(d, np.maximum(T[0, 0] - y, y - T[-1, 0]), .012)

def grad(f, p, e=8e-4):
    g = np.empty_like(p)
    for i in range(3):
        d = np.zeros(3); d[i] = e; g[:, i] = f(p + d) - f(p - d)
    return nrm(g)

def mesh(f, lo, hi, h, sharp=True, ne=8e-4):
    """Surface nets, then vertices are pulled exactly onto the surface."""
    lo, hi = V(*lo), V(*hi); n = np.ceil((hi - lo) / h).astype(int) + 1
    ax = [lo[i] + h * np.arange(n[i]) for i in range(3)]
    F = np.empty(n)
    for i in range(0, n[0], 24):
        g = np.stack(np.meshgrid(ax[0][i:i+24], ax[1], ax[2], indexing='ij'), -1); F[i:i+24] = f(g)
    S = F < 0
    c = np.zeros(n - 1, int)
    off = [(i, j, k) for i in (0, 1) for j in (0, 1) for k in (0, 1)]
    sl = lambda o: tuple(slice(o[a], n[a] - 1 + o[a]) for a in range(3))
    for o in off: c += S[sl(o)]
    act = (c > 0) & (c < 8); idx = np.full(n - 1, -1); cells = np.argwhere(act); idx[act] = np.arange(len(cells))
    acc = np.zeros((len(cells), 3)); cnt = np.zeros(len(cells)); ci = tuple(cells.T)
    for o in off:
        for a in range(3):
            if o[a]: continue
            q = list(o); q[a] = 1
            f0, f1 = F[sl(o)][ci], F[sl(q)][ci]; cr = (f0 < 0) != (f1 < 0)
            t = f0 / np.where(cr, f0 - f1, 1); pt = np.tile(V(*o), (len(cells), 1)); pt[:, a] = t
            acc[cr] += pt[cr]; cnt[cr] += 1
    P = lo + h * (cells + acc / cnt[:, None])
    quads = []
    for a in range(3):
        b, d = (a + 1) % 3, (a + 2) % 3
        s0 = [slice(None)] * 3; s1 = [slice(None)] * 3; s0[a] = slice(0, -1); s1[a] = slice(1, None)
        A, B = S[tuple(s0)], S[tuple(s1)]; e = np.argwhere(A != B)
        e = e[(e[:, b] > 0) & (e[:, d] > 0) & (e[:, b] < n[b] - 1) & (e[:, d] < n[d] - 1)]
        inside = A[tuple(e.T)]
        def at(i, j):
            q = e.copy(); q[:, b] -= i; q[:, d] -= j; return idx[tuple(q.T)]
        q = np.stack([at(1, 1), at(0, 1), at(0, 0), at(1, 0)], 1); q[~inside] = q[~inside][:, ::-1]; quads.append(q)
    Q = np.concatenate(quads)
    for _ in range(2):
        g = grad(f, P); s = np.clip(f(P), -h * .5, h * .5); P = P - g * s[:, None] * .8
    N = grad(f, P, ne)
    # split each quad along its shorter diagonal
    d1 = ln(P[Q[:, 0]] - P[Q[:, 2]]); d2 = ln(P[Q[:, 1]] - P[Q[:, 3]]); k = d1 <= d2
    T = np.concatenate([Q[k][:, [0, 1, 2]], Q[k][:, [0, 2, 3]], Q[~k][:, [1, 2, 3]], Q[~k][:, [1, 3, 0]]])
    return P, N, T

def noise(p, s, seed=0):
    r = np.random.RandomState(seed); o = 0
    for i in range(6):
        d = nrm(r.randn(3)) * s * (1 + i * .35); o = o + np.sin(p @ d + r.rand() * 6.28 + 1.3 * np.sin(p @ nrm(r.randn(3)) * s * .6)) / (1 + i * .5)
    return o / 3

def ao(f, P, N, reach=.09):
    o = 0; w = 0
    for i, d in enumerate((.012, .03, .06, reach)):
        k = .75 ** i; o = o + k * np.clip(f(P + N * d) / d, 0, 1); w += k
    return .25 + .75 * o / w

def lin(rgb):
    c = np.asarray(rgb, float) / 255; return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)

class Pack:
    """meta JSON + quantised vertex data in one file; read by src/lib/globe/couple.ts"""
    def __init__(s): s.parts, s.blob, s.meta = [], b'', {}
    def _put(s, a):
        s.width = a.dtype.itemsize
        while len(s.blob) % 4: s.blob += b'\0'
        # planes of differences between neighbours: gzip then halves the download
        o = len(s.blob); a = a.reshape(len(a), -1).astype('<i4'); d = np.diff(a, axis=0, prepend=0 * a[:1]).T.ravel(); w = s.width; z = (d & (255 if w == 1 else 65535 if w == 2 else 0xffffffff)).astype('<u4')
        for b in range(w): s.blob += ((z >> (8 * b)) & 255).astype('u1').tobytes()
        return o
    def add(s, who, mat, P, N, T, col=None, rough=.5, occ=1., W=None, uv=None):
        n = len(P); lo, hi = P.min(0), P.max(0); rng = np.maximum(hi - lo, 1e-6)
        # order vertices by first use: smaller after gzip, faster on the GPU
        _, first = np.unique(T.ravel(), return_index=True); order = T.ravel()[np.sort(first)]
        rank = np.full(n, -1); rank[order] = np.arange(len(order)); T = rank[T]; sel = lambda a: np.broadcast_to(a, (n,) + np.shape(a)[1:])[order]
        P, N = P[order], N[order]; n = len(P)
        e = dict(who=who, mat=mat, n=n, lo=lo.round(5).tolist(), rng=rng.round(5).tolist(), t=len(T) * 3)
        e['p'] = s._put(np.round((P - lo) / rng * 65535).astype('<u2')); e['nn'] = s._put(np.round(N * 127).astype('i1'))
        if col is not None:
            c = np.empty((n, 4)); c[:, :3] = np.sqrt(np.clip(np.broadcast_to(col, (len(rank), 3))[order], 0, 1)); c[:, 3] = 1; e['c'] = s._put(np.round(c[:, :3] * 255).astype('u1'))
        ra = np.empty((n, 2)); ra[:, 0] = np.broadcast_to(rough, (len(rank),))[order]; ra[:, 1] = np.broadcast_to(occ, (len(rank),))[order]
        e['ra'] = s._put(np.round(np.clip(ra, 0, 1) * 255).astype('u1'))
        if uv is not None: e['uv'] = s._put(np.round(np.clip(uv[order], 0, 1) * 65535).astype('<u2'))
        if W is not None and (W == W[0]).all(): e['b'] = int(W[0].argmax())
        elif W is not None:
            W = W[order]; i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w /= w.sum(1, keepdims=True); q = np.round(w * 255).astype(int); q[:, 0] += 255 - q.sum(1)
            e['si'] = s._put(i.astype('u1')); e['sw'] = s._put(q.astype('u1'))
        e['wide'] = int(n > 65535); e['i'] = s._put(T.astype('<u4' if n > 65535 else '<u2'))
        s.parts.append(e); print(f'  {who}/{mat}: {n} verts, {len(T)} tris')
    def merge(s, o):
        while len(s.blob) % 4: s.blob += b'\0'
        k = len(s.blob); s.blob += o.blob
        for e in o.parts:
            for q in ('p', 'nn', 'c', 'ra', 'uv', 'si', 'sw', 'i'):
                if q in e: e[q] += k
            s.parts.append(e)
        s.meta.update(o.meta)
    def save(s, path):
        j = json.dumps(dict(s.meta, parts=s.parts), separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
        open(path, 'wb').write(gzip.compress(struct.pack('<I', len(j)) + j + s.blob, 9, mtime=0))

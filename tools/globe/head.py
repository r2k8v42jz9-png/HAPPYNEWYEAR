"""Two sculpted, painted heads and their hair. Head space: origin between the eyes, y up, z forward, life size in metres."""
import numpy as np
from sdf import *

HIM = dict(
    s=1.0, cr=(.0750, .092, .097), mid=(.0600, .078, .065), jaw=.0445, jawy=-.056, chinw=.0125, chin=(0, -.101, .057), chinr=.0165,
    cheek=.0, brow=.0140, nose_w=.0112, nose_l=.0, lip=(.0245, .0058, .0082), eye=(.0158, .0053, -.0036, .06), bridge=.0082,
    skin=(224, 178, 143), blush=(206, 128, 104), blush_a=.22, lipc=(178, 104, 92), brow_c=(30, 22, 20), liner=.35)
HER = dict(
    s=.925, cr=(.0745, .092, .096), mid=(.0585, .078, .064), jaw=.0375, jawy=-.054, chinw=.0095, chin=(0, -.101, .057), chinr=.0150,
    cheek=.003, brow=.0110, nose_w=.0092, nose_l=.0015, lip=(.0215, .0068, .0088), eye=(.0168, .0070, -.0044, .10), bridge=.0068,
    skin=(240, 205, 188), blush=(226, 128, 130), blush_a=.42, lipc=(184, 66, 78), brow_c=(46, 32, 30), liner=1.)
EX, EZ, ER = .0315, .0655, .0128

def lids(ex, P):
    """Upper and lower lid curves across one eye; ex runs from the inner corner (-) to the outer (+)."""
    w, u, l, t = P['eye']; k = np.clip(1 - (ex / w) ** 2, 0, 1)
    return u * k ** .72 + t * ex, l * k ** .85 + t * ex

def skull(p, P):
    q = p.copy(); q[..., 0] = np.abs(q[..., 0]); a = lambda *c: V(*c)
    f = ell(q, (0, .025, -.012), P['cr'])
    f = smin(f, ell(q, (0, -.028, .021), P['mid']), .030)
    f = smin(f, cone(q, (P['jaw'], P['jawy'], .000), (P['chinw'], -.099, .050), .0165, .0165), .034)
    f = smin(f, ln(q - a(*P['chin'])) - P['chinr'], .022)
    f = smin(f, ell(q, (.041, -.026, .050), (.024 + P['cheek'], .019, .021)), .022)
    f = smin(f, ell(q, (.030, -.058, .036), (.0245 + P['cheek'], .030, .030)), .030)
    f = smin(f, cone(q, (0, .017, .0705), (.040, .019, .060), P['brow'], P['brow'] - .003), .018)
    # nose
    L = P['nose_l']
    f = smax(f, -ell(q, (.0165, .000, .092), (.0085, .013, .011)), .012)
    f = smin(f, cone(q, (0, .010, .0795), (0, -.029 + L, .0965), P['bridge'] - .001, P['bridge'] + .0008), .010)
    f = smin(f, ln(q - a(0, -.0335 + L, .0985)) - .0098, .008)
    f = smin(f, ell(q, (P['nose_w'], -.0365 + L, .0865), (.0066, .0066, .0100)), .006)
    # mouth
    lw, lu, ll = P['lip']
    f = smin(f, ell(q, (0, -.066, .064), (.031, .023, .0215)), .018)
    x = q[..., 0]; arch = -(x / lw) ** 2 * .0015
    up = q.copy(); up[..., 1] -= arch + .0008 * np.exp(-((x - .005) / .005) ** 2)
    f = smin(f, cone(up, (0, -.0608, .0835), (lw * .82, -.0628, .0685), lu * .78, .0018), .005)
    f = smin(f, cone(up, (0, -.0702, .0815), (lw * .78, -.0668, .0685), ll * .80, .0018), .005)
    mo = np.sqrt((q[..., 1] + .0648 - .0012 * (x / lw) ** 2) ** 2 + (np.maximum(q[..., 2] - .0, 0) - .092 + 1.1 * x * x / .05) ** 2 * .10)
    f = smax(f, np.where(x < lw * 1.02, .0014 - mo, -1), .002)
    return f

def face(p, P):
    f = skull(p, P); q = p.copy(); q[..., 0] = np.abs(q[..., 0]); ex = q[..., 0] - EX; y = q[..., 1]
    r = ln(q - V(EX, 0, EZ)); up, lo = lids(ex, P)
    opening = np.minimum(np.minimum(up - y, y - lo), P['eye'][0] - np.abs(ex))
    f = smax(f, -ell(q, (EX, .002, .088), (.021, .0125, .0125)), .010)
    f = smin(f, r - ER - .0019, .006)
    f = np.where(q[..., 2] > .05, np.maximum(f, opening), f)
    return np.minimum(f, r - ER)

C = V(0, -.012, .004)
def sphere_map(P, nu, nv):
    """The head as a height field around C, with rows and columns crowded towards the face."""
    s = np.linspace(-1, 1, nu); t = np.linspace(-1, 1, nv)
    az = np.pi * (.33 * s + .67 * s ** 3); po = np.pi / 2 * (.42 * t + .58 * t ** 3)  # latitude, bottom -> top
    A, O = np.meshgrid(az, po); d = np.stack([np.sin(A) * np.cos(O), np.sin(O), np.cos(A) * np.cos(O)], -1).reshape(-1, 3)
    R = np.full(len(d), .17); f = lambda p: face(p, P)
    for _ in range(70): R -= np.clip(f(C + d * R[:, None]), -.004, .02) * .62
    return d, R

def paint(P, him, size=1024):
    d, R = sphere_map(P, size // 2, size // 2); p = (C + d * R[:, None])
    N = grad(lambda q: face(q, P), p, 6e-4)
    x, y, z = p.T; ax = np.abs(x); front = ss(.02, .05, z); ex = ax - EX
    col = np.tile(lin(P['skin']), (len(p), 1)); rough = np.full(len(p), .56)
    def lay(c, m):
        nonlocal col; m = np.clip(m, 0, 1)[:, None]; col = col * (1 - m) + lin(c) * m
    blob = lambda cx, cy, rx, ry: np.exp(-((ax - cx) / rx) ** 2 - ((y - cy) / ry) ** 2) * front
    lay(P['blush'], P['blush_a'] * blob(.043, -.030, .022, .017))
    lay(P['blush'], P['blush_a'] * .55 * blob(0, -.036, .013, .010))
    lay((206, 140, 116), .16 * blob(0, -.108, .03, .015))
    lay(P['blush'], .35 * (1 - ss(.0, .05, z)) * ss(.066, .074, ax))
    # contact shading: sockets, under the lip, beside the nose
    lay((150, 96, 78), .30 * blob(.0170, .002, .008, .010)); lay((150, 96, 78), .22 * blob(0, -.0815, .015, .0045)); lay((140, 80, 66), .30 * blob(.0165, -.038, .0032, .009))
    lay((60, 28, 24), .85 * blob(.0062, -.0432 + P['nose_l'], .0032, .0018) * ss(.075, .085, z))
    # brows
    if him: yb = np.interp(ax, [.012, .024, .040, .0535], [.0165, .0195, .0205, .0150]); th = np.interp(ax, [.012, .020, .040, .0545], [.0030, .0042, .0038, .0008])
    else: yb = np.interp(ax, [.0125, .026, .040, .054], [.0172, .0205, .0222, .0165]); th = np.interp(ax, [.0125, .020, .038, .055], [.0022, .0029, .0025, .0006])
    hairs = .82 + .18 * np.sin(ax * 5200 + y * 2600)
    lay(P['brow_c'], ss(1.25, .55, np.abs(y - yb) / th) * ss(.0105, .0150, ax) * ss(.0565, .052, ax) * front * hairs * (.94 if him else .86))
    # eyes
    up, lo = lids(ex, P); w = P['eye'][0]; ins = np.minimum(np.minimum(up - y, y - lo), w - np.abs(ex)); eye = ss(-.0003, .0004, ins) * front
    if not him: lay((168, 92, 92), .34 * ss(.012, .003, np.abs(y - up - .003)) * ss(w * 1.35, w * .7, np.abs(ex)) * (1 - eye) * front)
    lay((92, 56, 46), .5 * ss(.0011, .0002, np.abs(y - up - .0036 - .03 * ex)) * ss(w * 1.05, w * .6, np.abs(ex)) * front)
    lay((214, 200, 190), eye); lay((150, 116, 108), eye * .55 * ss(.0026, .0, up - y)); lay((206, 150, 140), eye * .7 * ss(.0022, 0, w + ex))
    iy = .0004; ir = np.sqrt(ex ** 2 + (y - iy) ** 2)
    lay((44, 26, 20), eye * ss(.0066, .0058, ir)); lay((92, 58, 38), eye * .8 * ss(.0050, .0030, ir) * ss(.004, -.004, y)); lay((10, 7, 8), eye * ss(.0030, .0024, ir))
    gl = np.sqrt((x - np.sign(x) * EX + .0018) ** 2 + (y - .0021) ** 2); lay((255, 250, 242), eye * ss(.0014, .0008, gl))
    rough = np.where(eye > .5, .12, rough)
    ld = np.where(ex > -w, np.abs(y - up), 1); lt = np.interp(ex, [-w, 0, w], [.0004, .0009, .0016]) * (1 if him else 1.35)
    lay((22, 14, 14), (.72 if him else 1.) * ss(lt * 1.6, lt * .7, ld) * ss(w * 1.06, w, np.abs(ex)) * front)
    if not him:  # her winged liner and lashes
        wx = ex - w * .78; wl = P['eye'][3] * ex + .0006 + wx * .52
        lay((20, 12, 14), ss(1.2, .6, np.abs(y - wl) / np.maximum(.0014 * (1 - wx / .0085), .0002)) * (wx > 0) * (wx < .0085) * front)
        lay((60, 34, 34), .5 * ss(.0011, .0003, np.abs(y - lo)) * ss(-w * .2, w * .6, ex) * ss(w * 1.03, w * .95, ex) * front)
    # lips
    lw, lu, ll = P['lip']; k = np.clip(1 - (ax / lw) ** 2, 0, 1); mid = -.0648 + .0012 * (ax / lw) ** 2
    top = mid + lu * 1.18 * k ** .8 - .0012 * np.exp(-(ax / .0035) ** 2); bot = mid - ll * 1.12 * k ** .75
    lip = ss(-.0006, .0010, np.minimum(top - y, y - bot)) * ss(lw * 1.01, lw * .94, ax) * front * ss(.05, .065, z)
    lay(P['lipc'], lip * (.62 if him else .88)); lay((86, 30, 32), .8 * ss(.0011, .0002, np.abs(y - mid)) * ss(lw * 1.04, lw * .9, ax) * front)
    lay((255, 226, 216), lip * .16 * np.exp(-((y - mid + ll * .55) / .0022) ** 2 - (ax / .010) ** 2)); rough = np.where(lip > .5, .34 if not him else .46, rough)
    # their own small marks
    for mx, my, mr in ([(-.0175, -.020, .0011)] if him else [(-.0008, -.0125, .0008), (.0024, -.0245, .0008)]):
        lay((58, 34, 28), .9 * ss(mr * 1.5, mr * .7, np.sqrt((x - mx) ** 2 + (y - my) ** 2)) * front)
    # scalp under the hair, so no skin glints between locks
    sc = scalp(p, him); lay((24, 17, 17), sc * .97); rough = mix(rough, .7, sc)
    occ = ao(lambda q: face(q, P), p, N, .03); col = col * (.62 + .38 * occ)[:, None]
    s = lin; img = np.where(col <= .0031308, col * 12.92, 1.055 * np.maximum(col, 1e-6) ** (1 / 2.4) - .055)
    g = (size // 2, size // 2); return img.reshape(*g, 3)[::-1], rough.reshape(g)[::-1]

def scalp(p, him):
    x, y, z = p.T; ax = np.abs(x)
    if him: line = np.interp(z, [-.1, -.03, .01, .035, .060, .085], [-.085, -.060, -.020, .020, .052, .066])
    else: line = np.interp(z, [-.1, -.03, .01, .035, .060, .085], [-.10, -.075, -.030, .020, .056, .070])
    return ss(-.004, .004, y - line)

def flow_locks(f, roots, flowf, length, lift, steps=16):
    """Comb each lock over the head: follow the flow, staying at a chosen height above the surface."""
    p = roots.copy(); out = [p.copy()]; nr = []
    ds = (length / steps)[:, None]
    for i in range(steps):
        t = (i + 1) / steps; g = grad(f, p); nr.append(g); d = flowf(p, t, g); d = d - g * (d * g).sum(-1, keepdims=True) * np.where((d * g).sum(-1, keepdims=True) < 0, 1, .35); d = nrm(d)
        p = p + d * ds; g = grad(f, p); e = f(p); want = lift(t); p = p + g * np.clip(want - e, -.012, .012)[:, None] * np.where(e < want, 1, .75)[:, None]; out.append(p.copy())
    nr.append(grad(f, p)); return np.stack(out, 1), np.stack(nr, 1)

def ribbons(path, up, width, thick, seed=0, twist=.25, tip=.04, rootw=.55):
    """Each lock is a shallow arched ribbon, tapered at both ends. u runs across the strands, v along them."""
    m, k = path.shape[:2]; r = np.random.RandomState(seed); tan = nrm(np.gradient(path, axis=1)); side = nrm(np.cross(tan, up)); n = np.cross(side, tan)
    tw = (r.rand(m, 1) - .5) * 2 * twist; side = side * np.cos(tw)[..., None] + n * np.sin(tw)[..., None]; n = np.cross(side, tan)
    t = np.linspace(0, 1, k); prof = np.where(t < .35, mix(rootw, 1, ss(0, .35, t)), mix(1, tip, ss(.35, 1.03, t) ** 1.35))
    A = np.array([-1, -.42, .42, 1]); H = np.array([0, .82, .82, 0]); q = len(A)
    w = width[:, None] * prof; h = thick[:, None] * prof ** .6
    P = path[:, :, None] + side[:, :, None] * (w[..., None] * A)[..., None] + n[:, :, None] * (h[..., None] * H)[..., None]
    N = nrm(n[:, :, None] + side[:, :, None] * (A * .85)[None, None, :, None])
    u = (np.arange(q) / (q - 1))[None, None] * .16 + r.rand(m)[:, None, None] * .84; vv = np.broadcast_to(t[None, :, None], (m, k, q)); UV = np.stack([np.broadcast_to(u, (m, k, q)), vv], -1)
    i = np.arange(m)[:, None, None] * k * q + np.arange(k - 1)[None, :, None] * q + np.arange(q - 1)[None, None]
    a, b, c, d = i, i + 1, i + q, i + q + 1; T = np.stack([np.stack([a, b, d], -1), np.stack([a, d, c], -1)], -2).reshape(-1, 3)
    # make the arched side face outwards
    P, N, UV = P.reshape(-1, 3), N.reshape(-1, 3), UV.reshape(-1, 2); fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]]); flip = (fn * N[T[:, 0]]).sum(-1) < 0; T[flip] = T[flip][:, ::-1]
    return P, N, T, UV

def join(*parts):
    o = 0; P, N, T, U = [], [], [], []
    for p, n, t, u in parts: P.append(p); N.append(n); T.append(t + o); U.append(u); o += len(p)
    return map(np.concatenate, (P, N, T, U))

def fib(n):
    i = np.arange(n) + .5; y = 1 - 2 * i / n; a = np.pi * (1 + 5 ** .5) * i; r = np.sqrt(1 - y * y); return np.stack([r * np.cos(a), y, r * np.sin(a)], -1)

def on_skull(d, f):
    R = np.full(len(d), .17)
    for _ in range(50): R -= np.clip(f(C + d * R[:, None]), -.004, .02) * .7
    return C + d * R[:, None]

def hair_him():
    P = HIM; f = lambda p: skull(p, P); r = np.random.RandomState(4); parts = []
    crown = V(-.012, .110, -.046)
    for layer, (n, h0, wd) in enumerate([(380, .004, .0105), (640, .010, .0085), (820, .0145, .0074)]):
        roots = on_skull(fib(n), f); sc = scalp(roots, True); keep = (sc > .6) & ((layer < 2) | (roots[:, 1] > .01)); R = roots[keep] + r.randn(keep.sum(), 3) * .002; m = len(R)
        front = ss(-.005, .045, R[:, 2] + .25 * (R[:, 1] - .07))
        L = mix(.050, .088, ss(.0, .09, R[:, 1])) * (.85 + .3 * r.rand(m)) + front * .010
        jit = r.randn(m, 3) * .035; clump = np.sin(R @ V(60, 25, 50))[:, None] * V(.09, 0, .07)
        def flow(p, t, g, front=front, jit=jit, clump=clump):
            away = nrm(p - crown); w = np.exp(-(ln(p - crown) / .02) ** 2)[:, None]
            back = away * .8 + V(0, -.8, 0) * (.35 + .65 * t) + V(0, 0, -.10)
            sweep = V(-.72, -.50, .34) + V(-.25, -.30, -.25) * t   # the long fringe crosses the forehead from his left
            return nrm(back * (1 - front)[:, None] + sweep * front[:, None] + (jit + clump) * (.3 + .9 * t) + w * jit * 3)
        vol = h0 + .0014 * r.rand(m) + .010 * ss(.03, .10, R[:, 1]) * ss(.004, .012, h0 + 0 * R[:, 1]); lift = lambda t, vol=vol: vol * (.55 + .75 * np.sin(min(t * 1.25 + .25, 1.57)) - .75 * t ** 3) + .0015
        path, up = flow_locks(f, R, flow, L, lift, 9)
        x = path[..., 0]; low = np.where((path[..., 2] > .040) & (np.abs(x) < .066), -.003 + .029 * ss(-.045, .050, x), -.115) + .008 * r.rand(m)[:, None]
        short = path[..., 1] < low; path[..., 1] = np.where(short, low + (path[..., 1] - low) * .06, path[..., 1])
        parts.append(ribbons(path, up, wd * (.6 + .7 * r.rand(m)), .0014 + .0006 * r.rand(m), 10 + layer, .10, .10))
    return join(*parts)

def hair_her(body):
    """body: distance to her neck, shoulders and dress in head space, so the long hair rests on them."""
    P = HER; r = np.random.RandomState(9); parts = []
    f0 = lambda p: skull(p, P)
    # the hair keeps its own volume behind the neck before it meets her back
    f = lambda p: smin(smin(f0(p), cone(p, (0, -.02, -.030), (0, -.20, -.055), .070, .062), .03), body(p), .03)
    for layer, (n, h0, wd) in enumerate([(240, .003, .0110), (380, .0065, .0088), (430, .0100, .0068)]):
        roots = on_skull(fib(n), f0); sc = scalp(roots, False); keep = (sc > .6) & ((layer < 2) | (roots[:, 1] > .0)); R = roots[keep] + r.randn(keep.sum(), 3) * .0018
        k = 64; pz = np.linspace(-1.25, .62, k); part = on_skull(nrm(np.stack([np.where(np.arange(k) % 2, .012, -.012), 0 * pz + .8, pz], -1)), f0); R = np.concatenate([R, part]); m = len(R)
        sg = np.where(R[:, 0] >= 0, 1., -1.); zz = R[:, 2]
        end = -.40 + .07 * r.rand(m) + .05 * ss(.0, .05, zz); L = (R[:, 1] - end) * 1.13 + .03
        jit = r.randn(m, 3) * .07; ph = r.rand(m) * .9
        def flow(p, t, g, sg=sg, jit=jit, zz=zz, ph=ph):
            y = p[:, 1]; top = ss(.045, .095, y)[:, None]; side = np.stack([sg, -.25 + 0 * sg, -.10 + 0 * sg], -1)
            d = side * top * 1.3 + V(0, -1, 0) * (1.15 - top)
            fr = ss(.00, .07, p[:, 2])[:, None]; d = d + V(0, 0, -1) * fr * 1.0 * ss(.075, .02, y)[:, None]
            nk = ss(-.03, -.10, y)[:, None]; d = d + np.stack([-sg * (.35 + 1.5 * ss(.065, .095, np.abs(p[:, 0]))), 0 * sg, -1.5 * ss(-.085, -.02, p[:, 2]) - .10], -1) * nk * ss(-.26, -.12, y)[:, None]
            wv = np.sin(y * 44 + ph + sg) * ss(-.10, -.26, y); d = d + np.stack([wv * .55, 0 * wv, wv * .28], -1); return nrm(d + jit * (.5 + t))
        vol = h0 + .003 * r.rand(m); lift = lambda t, vol=vol: vol * (.35 + 1.0 * ss(0, .15, t) + .3 * t) + .0012
        path, up = flow_locks(f, R, flow, L, lift, 13); parts.append(ribbons(path, up, wd * (.75 + .55 * r.rand(m)) , .0030 + .0014 * r.rand(m), 30 + layer, .25, .10))
    # her see-through fringe: fine separate wisps to the brows, longer towards the temples
    m = 46; x = np.linspace(-1, 1, m) + r.randn(m) * .03; R = on_skull(nrm(np.stack([x * .20, .74 - .10 * np.abs(x), .62 + 0 * x], -1)), f0); L = .060 + .030 * np.abs(x) ** 1.6 + r.randn(m) * .004
    def flow(p, t, g): return nrm(np.stack([x * (.40 + .55 * t) + .10 * np.sin(x * 40), -1 + 0 * x, .25 * (1 - t) + 0 * x], -1))
    path, up = flow_locks(f0, R, flow, L, lambda t: .0065 - .003 * t + .003 * np.sin(t * 3.1), 14); parts.append(ribbons(path, up, .0014 + .0012 * r.rand(m), np.full(m, .0010), 50, .2, .10, .9))
    # the longer pieces that frame her cheeks
    m = 34; sg = np.where(np.arange(m) % 2, 1., -1.); a = r.rand(m); R = on_skull(nrm(np.stack([sg * (.30 + .22 * a), .74 - .16 * a, .50 - .16 * a], -1)), f0); L = .135 + .075 * r.rand(m)
    def flow2(p, t, g): return nrm(np.stack([sg * (.75 * ss(.02, .06, p[:, 1]) - .10 * ss(-.03, -.09, p[:, 1])), -1 + 0 * sg, .12 - .55 * ss(.04, -.02, p[:, 1]) * ss(.045, .055, p[:, 2])], -1))
    path, up = flow_locks(f0, R, flow2, L, lambda t: .0085 + .002 * np.sin(t * 6), 18); parts.append(ribbons(path, up, .0030 + .0026 * r.rand(m), np.full(m, .0020), 51, .3, .08, .8))
    return join(*parts)

def ear(P):
    def f(p):
        q = p - V(P['cr'][0] - .001, -.012, -.012); c, s = np.cos(.35), np.sin(.35); q = np.stack([q[..., 0] * c - q[..., 2] * s * -1, q[..., 1], q[..., 2] * c - q[..., 0] * s], -1)
        o = ell(q, (0, 0, 0), (.0075, .030, .017)); return smax(o, -ell(q, (.007, .003, .002), (.0065, .020, .010)), .004)
    return f

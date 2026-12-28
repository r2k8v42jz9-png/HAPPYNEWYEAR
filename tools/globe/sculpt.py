"""Sculpts the two dancers. Run:  python3 tools/globe/sculpt.py   (needs numpy and Pillow)
Writes public/models/couple.bin and the two painted face textures."""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from sdf import *; import head as H
from PIL import Image
OUT = os.path.join(os.path.dirname(__file__), '../../public/models'); os.makedirs(OUT, exist_ok=True)
pk = Pack(); quick = 'quick' in sys.argv

def put_head(who, P, body=None):
    import body as B
    O = V(0, B.EYE_M, .014) if who == 'him' else V(0, B.EYE_W, .012)
    def hw(q, hair=False):
        W = B.one(q, 'head')
        if hair and who == 'her':
            y = q[:, 1]; a, b = ss(1.50, 1.36, y), ss(1.38, 1.18, y); W[:, 2] = 1 - a; W[:, 15] = a * (1 - b); W[:, 16] = a * b
        return W
    nu, nv = 124, 100; d, R = H.sphere_map(P, nu, nv); p = H.C + d * R[:, None]; N = grad(lambda q: H.face(q, P), p, 7e-4)
    i = np.arange(nv - 1)[:, None] * nu + np.arange(nu - 1)[None]; T = np.stack([np.stack([i, i + 1, i + nu + 1], -1), np.stack([i, i + nu + 1, i + nu], -1)], -2).reshape(-1, 3)
    a = p[T]; area = ln(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0])); T = T[area > 1e-10]
    U = np.stack(np.meshgrid(np.linspace(0, 1, nu), np.linspace(0, 1, nv)), -1).reshape(-1, 2); s = P['s']; him = who == 'him'
    pk.add(who, 'face', p * s + O, N, T, uv=U, W=hw(p))
    e = H.ear(P); q, n, t = mesh(e, (.06, -.05, -.045), (.10, .03, .03), .0026, ne=4e-4); m = q * V(-1, 1, 1); q2 = np.concatenate([q, m]); n2 = np.concatenate([n, n * V(-1, 1, 1)]); t2 = np.concatenate([t, t[:, ::-1] + len(q)])
    if him: pk.add(who, 'ear', q2 * s + O, n2, t2, W=hw(q2), col=lin(P['skin']) * V(1, .92, .9), rough=.6)
    hp, hn, ht, hu = H.hair_him() if him else H.hair_her(body or (lambda p: ln(p - V(0, -.2, -.03)) - .06))
    full = lambda q: np.minimum(H.skull(q, P) - (.012 * H.scalp(q.reshape(-1, 3), him).reshape(q.shape[:-1])), 9)
    occ = np.clip(.62 + .38 * ss(.002, .020, H.skull(hp, P)), 0, 1); pk.add(who, 'hair', hp * s + O, hn, ht, uv=hu, W=hw(hp * s + O, True), occ=occ, rough=.4)
    img, ro = H.paint(P, him, 1024 if quick else 2048)
    Image.fromarray((np.clip(img, 0, 1) * 255).astype('u1')).save(f'{OUT}/{who}-face.webp', quality=90, method=6)
    return ro
def job(k):
    import body
    global pk
    pk = Pack(); body.build(pk, put_head, k); return pk
if __name__ == '__main__':
    from multiprocessing import Pool
    out = Pack()
    with Pool(5) as p:
        for q in p.map(job, ['head-him', 'head-her', 'him', 'hands', 'her'], chunksize=1): out.merge(q)
    out.save(f'{OUT}/couple.bin.gz'); print(os.path.getsize(f'{OUT}/couple.bin.gz') // 1024, 'KB')

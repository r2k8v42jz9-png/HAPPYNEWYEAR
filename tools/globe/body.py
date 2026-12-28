"""Bodies and clothes, sculpted directly in the waltz hold so nothing has to bend far when they dance.
Each dancer has their own space: standing at the origin, facing +z, their left is +x. He is 1.95 m, she is 1.70 m."""
import numpy as np
from sdf import *; import head as H

D = .43  # distance between the two dancers' centres
him = lambda x, y, z: V(x, y, z + D / 2)          # shared (couple) space -> his
her = lambda x, y, z: V(-x, y, D / 2 - z)         # shared space -> hers
hdir = lambda x, y, z: nrm(V(x, y, z)); wdir = lambda x, y, z: nrm(V(-x, y, -z))

EYE_M, EYE_W = 1.95 - .117, 1.70 - .117 * .925
def elbow(s, w, a, b, pole):
    d = w - s; L = ln(d); u = d / L; L = min(L, (a + b) * .998); x = (a * a - b * b + L * L) / (2 * L); h = np.sqrt(max(a * a - x * x, 0)); p = nrm(pole - u * (pole @ u)); return s + u * x + p * h

JM = dict(pelvis=V(0, 1.0, 0), chest=V(0, 1.16, 0), neck=V(0, 1.69, -.018), sL=V(.188, 1.585, -.008), sR=V(-.188, 1.585, -.008),
          wL=him(.500, 1.395, -.055), wR=him(-.185, 1.175, .150), hipL=V(.092, 1.0, 0), hipR=V(-.092, 1.0, 0), kneeL=V(.092, .54, .012), kneeR=V(-.092, .54, .012), ankL=V(.092, .092, -.02), ankR=V(-.092, .092, -.02))
UM, FM = .335, .285
JM['poleL'], JM['poleR'] = V(.25, -1, -.1), V(-1, -.45, .1)
JM['eL'] = elbow(JM['sL'], JM['wL'], UM, FM, JM['poleL']); JM['eR'] = elbow(JM['sR'], JM['wR'], UM, FM, JM['poleR'])
JW = dict(pelvis=V(0, .92, 0), chest=V(0, 1.06, 0), neck=V(0, 1.465, -.016), sL=V(.150, 1.382, -.008), sR=V(-.150, 1.382, -.008),
          wR=her(.478, 1.438, .035), wL=her(-.215, 1.636, -.078), hipL=V(.075, .92, 0), hipR=V(-.075, .92, 0), kneeL=V(.07, .49, .01), kneeR=V(-.07, .49, .01), ankL=V(.065, .115, -.02), ankR=V(-.065, .115, -.02))
UW, FW = .275, .240
JW['poleR'], JW['poleL'] = V(-.3, -1, -.1), V(1, -.25, .1)
JW['eL'] = elbow(JW['sL'], JW['wL'], UW, FW, JW['poleL']); JW['eR'] = elbow(JW['sR'], JW['wR'], UW, FW, JW['poleR'])
BONES = ['pelvis', 'chest', 'head', 'uaL', 'faL', 'haL', 'uaR', 'faR', 'haR', 'thL', 'shL', 'ftL', 'thR', 'shR', 'ftR', 'hairA', 'hairB']
ix = {b: i for i, b in enumerate(BONES)}

def torso_w(y, J, lo=-.10, hi=.10):
    W = np.zeros((len(y), len(BONES))); c = J['chest'][1]; t = ss(c + lo, c + hi, y); W[:, 0] = 1 - t; W[:, 1] = t; return W
def head_w(P, J, W):
    t = ss(J['neck'][1] - .055, J['neck'][1] + .045, P[:, 1])[:, None] * ss(.12, .09, np.hypot(P[:, 0], P[:, 2]))[:, None]; W = W * (1 - t); W[:, 2] += t[:, 0]; return W
def arm_w(P, J, W, body, armd, k=1.):
    for S in 'LR':
        s, e, w = J['s' + S], J['e' + S], J['w' + S]; u, v = nrm(e - s), nrm(w - e)
        near = ss(.02, -.02, armd[S](P) - body(P))
        t = ss(-.045 * k, .075 * k, (P - s) @ u) * near; b = nrm(u + v); f = ss(-.035, .035, (P - e) @ b) * (near > .5); h = ss(-.02, .012, (P - w) @ v) * (near > .5) * f
        W = W * (1 - t)[:, None]; W[:, ix['ua' + S]] += t * (1 - f); W[:, ix['fa' + S]] += t * f * (1 - h); W[:, ix['ha' + S]] += t * h
    return W
def leg_w(P, J, W, hip=.10):
    y = P[:, 1]; t = ss(J['hipL'][1] - .015, J['hipL'][1] - hip - .06, y); k = ss(J['kneeL'][1] + .06, J['kneeL'][1] - .06, y); l = ss(-.012, .012, P[:, 0])
    W = W * (1 - t)[:, None]
    for S, a in (('L', l), ('R', 1 - l)): W[:, ix['th' + S]] += t * (1 - k) * a; W[:, ix['sh' + S]] += t * k * a
    return W
def one(P, b): W = np.zeros((len(P), len(BONES))); W[:, ix[b]] = 1; return W

def hand(wrist, elbow_, d, palm, left, curl, thumb=.6, s=1., spread=1.):
    """A relaxed hand. d: towards the fingertips, palm: the way the palm faces."""
    d = nrm(d); fore = nrm(wrist - elbow_); n = nrm(palm - d * (palm @ d)); t = np.cross(n, d) if left else np.cross(d, n)  # t: towards the thumb
    at = lambda a, b, c: wrist + (t * a + d * b + n * c) * s
    caps = []
    for i, (bx, L) in enumerate(zip((.029, .0095, -.0100, -.0275), (.074, .083, .077, .061))):
        p = at(bx, .092 - .004 * abs(i - 1.2), .000); a = curl[i] * .45 if len(curl) > 4 else curl[i] * .5; sp = (1.2 - i) * .07 * spread; q = d * np.cos(sp) + t * np.sin(sp)
        for j, l in enumerate((.46, .31, .23)):
            v = q * np.cos(a) + n * np.sin(a); e = p + v * L * l * s; caps.append((p, e, (.0088 - .0010 * j) * s, (.0082 - .0012 * j) * s)); p = e; a += curl[i] * (.85 if j == 0 else .6)
    p0 = at(.022, .018, .006); p1 = at(.044, .050, .014 + .012 * thumb); p2 = at(.050, .078, .018 + .020 * thumb); p3 = at(.050, .102, .020 + .030 * thumb)
    th = [(p0, p1, .0140 * s, .0112 * s), (p1, p2, .0104 * s, .0090 * s), (p2, p3, .0088 * s, .0070 * s)]
    c = at(0, .048, 0); R = np.stack([t, d, n], 1)
    def f(p):
        o = box((p - c) @ R, (.040 * s, .050 * s, .0135 * s), .0125 * s)
        o = smin(o, ell((p - c) @ R, (.018 * s, -.012 * s, .006 * s), (.020 * s, .032 * s, .014 * s)), .012 * s)
        o = smin(o, cone(p, wrist - fore * .045 * s, wrist + d * .012 * s, .0245 * s, .0245 * s), .022 * s)
        fi = np.minimum.reduce([cone(p, *k) for k in caps]); o = smin(o, fi, .009 * s)
        return smin(o, np.minimum.reduce([cone(p, *k) for k in th]), .010 * s)
    pts = np.array([q for k in caps + th for q in k[:2]] + [wrist - fore * .045 * s]); return f, pts.min(0) - .035, pts.max(0) + .035

# ───────────────────────── him ─────────────────────────
JT = [(.83, .186, .122, -.004), (.95, .180, .122, -.004), (1.05, .164, .112, 0), (1.17, .153, .105, .002), (1.32, .170, .116, .004), (1.45, .186, .120, .002), (1.53, .182, .112, -.004), (1.60, .135, .080, -.014), (1.66, .072, .058, -.018), (1.70, .055, .05, -.018)]
def fold(p, a, b, amp, fr, seed, c=.5, w=.5):
    t = along(p, a, b); L = ln(b - a); q = nrm(np.cross(b - a, V(.3, .2, 1.))); s = np.sin(t * L * fr + (p - a) @ q * 38 + seed) * np.sin(t * L * fr * .43 + seed * 2 + (p - a) @ q * 17)
    return amp * s * np.exp(-((t - c) / w) ** 2)
def suit_arm(S, g=0.):
    s, e, w = JM['s' + S], JM['e' + S], JM['w' + S]; v = nrm(w - e); u = nrm(e - s)
    def f(p):
        o = smin(cone(p, s, e, .0625 + g, .0530 + g), cone(p, e, w - v * .022, .0530 + g, .0385 + g), .018)
        return o + fold(p, s, e, .0042, 92, 1. + (S == 'L'), .85, .45) + fold(p, e, w, .0036, 105, 2.4, .1, .45)
    return f
aL, aR = suit_arm('L'), suit_arm('R')
def torso_m(p, g=0.):
    o = table(p, JT, 2.35, g)
    for S in 'LR':
        s = JM['s' + S]; sg = 1 if S == 'L' else -1; o = smin(o, cone(p, (sg * .060, 1.640, -.018), s + V(sg * .004, -.004, 0), .042 + g, .0585 + g), .05)
    return o
VT, VB = 1.655, 1.165
def vee(p): y = p[..., 1]; t = np.clip((y - VB) / (VT - VB), 0, 1); return .062 * t ** .92
def jacket(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; ax = np.abs(x); o = torso_m(p)
    o = o + .0024 * np.sin(y * 60 + ax * 40) * np.exp(-((y - 1.17) / .07) ** 2)
    o = smin(o, np.minimum(aL(p), aR(p)), .035)
    v = vee(p) + .013 * ss(VB + .02, VB + .07, y)
    o = smin(o, smax(cone(p, (0, 1.58, -.030), (0, 1.690, -.015), .0810, .0770), y - 1.674 + .12 * z, .005), .012)
    # front opening, cutaway hem, back vent
    below = np.clip((VB - y) / .33, 0, 1); gap = np.where(y > VB, v, .001 + .070 * below ** 2.2); o = smax(o, np.where(z > .02, gap - ax, -1), .004)
    o = smax(o, np.where((z < 0) & (y < 1.0), .0022 - ax, -1), .003)
    button = ln(p - V(.012, VB - .012, .112)) - .0085; return np.minimum(o, button)
def lapel(p):
    """Satin peak lapels: a folded band lying on the chest."""
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; ax = np.abs(x); v = vee(p); t = np.clip((y - VB) / (VT - VB), 0, 1)
    out = np.interp(y, [VB, 1.22, 1.32, 1.44, 1.522, 1.532, 1.57, 1.62, 1.67], [.004, .024, .046, .066, .084, .058, .056, .046, .030])
    o = np.abs(np.minimum(torso_m(p), cone(p, (0, 1.58, -.030), (0, 1.690, -.015), .0810, .0770)) - .0022) - .0046 - .002 * ss(.0, .04, ax - v)
    return smax(smax(smax(o, np.maximum(v - ax, ax - v - out), .004), np.maximum(VB + .003 - y, y - 1.664 - .18 * z), .004), -.004 - z, .003)
def square(p):
    x, y = p[..., 0] - .108, p[..., 1] - 1.440; top = .017 + .008 * np.abs(((x / .0125) % 2) - 1) ; return smax(np.abs(torso_m(p) - .002) - .0035, np.maximum(np.maximum(np.abs(x) - .0235, -y), np.maximum(y - top, -p[..., 2])), .002)
def shirt(p):
    o = torso_m(p, -.011); n0, n1 = V(0, 1.625, -.022), V(0, 1.696, -.008)
    t = along(p, n0, n1); c = ln(p - n0 - t[..., None] * (n1 - n0)) - mix(.0690, .0645, t); c = smax(c, np.maximum(-t, t - 1 - .12 * (p[..., 2] < 0)) * .065, .003)
    c = smax(c, np.where(p[..., 2] > 0, .006 - np.abs(p[..., 0]) + .10 * (1.66 - p[..., 1]) * 0, -1), .003); o = smin(o, c, .006)
    for S in 'LR':
        e, w = JM['e' + S], JM['w' + S]; v = nrm(w - e); o = np.minimum(o, smax(cone(p, w - v * .06, w - v * .006, .0345, .0335), (p - w) @ v + .004, .003))
    return o
def tie(p):
    q = p - V(0, 1.634, .0555); x = np.abs(q[..., 0]); h = .0065 + .34 * x; o = np.maximum(np.maximum(np.abs(q[..., 1]) - h, x - .052), np.abs(q[..., 2] + .30 * x - .008) - .0060)
    o = o + .0012 * np.sin(q[..., 1] * 700) * ss(.05, .01, x); return smin(o - .002, ell(q, (0, 0, .010), (.0095, .0105, .0085)), .004)
def trousers(p):
    q = p.copy(); q[..., 0] = np.abs(q[..., 0]); h, k, a = JM['hipL'], JM['kneeL'], V(.092, .055, -.012)
    o = smin(cone(q, h + V(-.002, -.03, 0), k, .092, .0675), cone(q, k, a, .0675, .0570), .02)
    o = smin(o, ell(q, (0, 1.0, -.006), (.165, .125, .108)), .03)
    ang = q[..., 0] - .092; o = o - .0055 * np.exp(-(ang / .010) ** 2) * (np.abs(q[..., 2]) > .02) * ss(.95, .8, q[..., 1])
    o = o + fold(q, k + V(0, .12, 0), k - V(0, .12, 0), .0035, 95, .6, .5, .45) + .0045 * np.sin(q[..., 1] * 95 + q[..., 0] * 30) * ss(.20, .07, q[..., 1]) * ss(-.03, .05, q[..., 2])
    return smax(o, .050 - q[..., 1] - .10 * (q[..., 2] + .012), .004)
def shoe_m(sg):
    def f(p):
        q = p - V(sg * .092, 0, -.02); q[..., 0] = np.abs(q[..., 0] - sg * .006 * ss(0, .15, q[..., 2])) ; k = q * V(1, 1.25, 1)
        o = smin(cone(k, (0, .050, -.040), (0, .046, .120), .038, .041), cone(k, (0, .046, .120), (0, .034, .190), .041, .026), .02); o = smin(o, cone(k, (0, .095, -.018), (0, .060, .030), .038, .036), .03)
        sole = np.maximum(np.maximum(o - .004, q[..., 1] - .017), -q[..., 1] + .0005); sole = np.maximum(sole, np.where((q[..., 2] > .012) & (q[..., 2] < .055), .010 - q[..., 1], -1)); return np.minimum(smax(o, .016 - q[..., 1], .004), sole)
    return f
def neck_m(p): return smin(cone(p, (0, 1.745, .004), (0, 1.60, -.030), .0560, .0620), ell(p, (0, 1.655, .022), (.012, .016, .018)), .02)

# ───────────────────────── her ─────────────────────────
WT = [(.84, .162, .108, -.012), (.93, .160, .108, -.012), (1.00, .138, .094, -.006), (1.065, .1130, .0815, 0), (1.14, .1200, .0870, .002), (1.24, .1340, .0950, .006), (1.32, .1330, .0880, .002), (1.385, .1120, .0640, -.010), (1.43, .062, .048, -.016), (1.47, .045, .04, -.016)]
def torso_w_(p, g=0.):
    o = table(p, WT, 2.2, g); q = p.copy(); q[..., 0] = np.abs(q[..., 0]); o = smin(o, ell(q, (.055, 1.248, .062), (.056 + g, .056 + g, .046 + g)), .035)
    return smin(o, cone(q, (.045, 1.425, -.016), JW['sL'] + V(0, -.004, 0), .024 + g, .0400 + g), .04)
def skin_arm(S):
    s, e, w = JW['s' + S], JW['e' + S], JW['w' + S]; u = nrm(e - s)
    return lambda p: smin(cone(p, s, e, .0360, .0262), np.minimum(cone(p, e, e + (w - e) * .28, .0262, .0268), cone(p, e + (w - e) * .28, w, .0268, .0205)), .008)
sL_, sR_ = skin_arm('L'), skin_arm('R')
def skin_w(p):
    o = torso_w_(p, -.0045); o = smin(o, np.minimum(sL_(p), sR_(p)), .030); o = smin(o, cone(p, (0, 1.515, .002), (0, 1.40, -.020), .0440, .0490), .035)
    q = p.copy(); q[..., 0] = np.abs(q[..., 0]); o = smin(o, cone(q, (.014, 1.408, .036), (.110, 1.418, .012), .0065, .0060), .012)  # collarbones
    return smax(o, 1.17 - p[..., 1], .004)
def neckline(p): x, z = np.abs(p[..., 0]), p[..., 2]; return np.where(z > -.012, 1.372 + .42 * np.maximum(x - .03, 0), 1.352 + .55 * np.maximum(x - .02, 0))
def bodice(p):
    o = torso_w_(p, .0035); arm = np.minimum(cone(p, JW['sL'], JW['eL'], .0412, .0340), cone(p, JW['sR'], JW['eR'], .0412, .0340)); 
    ends = (p - JW['sL']) @ nrm(JW['eL'] - JW['sL']); ende = (p - JW['sR']) @ nrm(JW['eR'] - JW['sR']); cap = np.where(p[..., 0] > 0, ends, ende) - .062
    o = smin(o, smax(arm, cap, .004), .028)
    # satin drawn softly across the body to the waist
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; o = o + .0011 * (np.sin((y + x * .55) * 150 + 1.6 * np.sin(x * 19 + y * 9)) + .6 * np.sin((y + x * .7) * 83 + 2 * np.sin(x * 31))) * ss(1.36, 1.28, y) * ss(1.03, 1.08, y)
    o = smax(o, y - neckline(p), .004); return smax(o, 1.035 - y, .004)
def ribbon(p): o = np.abs(torso_w_(p, .0060)) - .0032; return smax(o, np.abs(p[..., 1] - 1.066 - .004 * np.sin(p[..., 0] * 20)) - .0085, .003)
def shoe_w(sg):
    def f(p):
        q = p - V(sg * .065, 0, -.02); o = smin(cone(q, (0, .066, -.026), (0, .024, .085), .0235, .0235), cone(q, (0, .022, .085), (0, .012, .150), .0235, .0085), .02)
        o = np.minimum(o, cone(q, (0, .070, -.040), (0, .004, -.044), .0100, .0045)); o = smax(o, -ell(q, (0, .070, .030), (.0205, .042, .066)), .003); return smax(o, -q[..., 1] + .0005, .002)
    return f
def foot_w(sg):
    def f(p): q = p - V(sg * .065, 0, -.02); return smin(smin(cone(q, (0, .055, -.022), (0, .026, .085), .0200, .0200), cone(q, (0, .115, -.004), (0, .070, -.014), .0245, .0220), .025), cone(q, (0, .42, .020), (0, .115, -.004), .0480, .0245), .03)
    return f

def emit(pk, who, mat, f, lo, hi, h, col, rough, W, full, occreach=.09, ne=8e-4):
    P, N, T = mesh(f, lo, hi, h, ne=ne); c = col(P) if callable(col) else lin(col); r = rough(P) if callable(rough) else rough
    pk.add(who, mat, P, N, T, col=c, rough=r, occ=ao(full, P, N, occreach), W=W(P)); return P

def build(pk, put_head, only):
    BLACK, SATIN, WHITE, BURG = (21, 21, 25), (14, 14, 17), (240, 234, 224), (104, 15, 32)
    pk.meta['him'] = dict(bones=BONES, joints={k: v.round(5).tolist() for k, v in JM.items()}); pk.meta['her'] = dict(bones=BONES, joints={k: v.round(5).tolist() for k, v in JW.items()}); pk.meta['gap'] = D
    Hw = V(0, EYE_W, .012); Hm = V(0, EYE_M, .014); s = H.HER['s']
    back = lambda p: np.minimum(torso_w_(p, .004), np.minimum(sL_(p), sR_(p)))
    if only == 'head-him': return put_head('him', H.HIM)
    if only == 'head-her': return put_head('her', H.HER, lambda p: back(p * s + Hw) / s)
    fm = lambda p: np.minimum.reduce([torso_m(p), aL(p), aR(p), trousers(p), H.skull((p - Hm), H.HIM)])
    sh = lambda f: (lambda p: f(p))
    if only == 'her': return build_her(pk, s, Hw)
    if only == 'hands': return build_hands(pk)
    # him
    def jw(P): return arm_w(P, JM, torso_w(P[:, 1], JM), torso_m, dict(L=aL, R=aR))
    emit(pk, 'him', 'cloth', jacket, (-.42, .80, -.17), (.58, 1.72, .43), .0098, BLACK, .80, jw, fm)
    emit(pk, 'him', 'cloth', lapel, (-.17, 1.15, -.03), (.17, 1.69, .16), .0050, SATIN, .30, lambda P: torso_w(P[:, 1], JM), lapel, .02)
    emit(pk, 'him', 'cloth', square, (.075, 1.43, .05), (.14, 1.475, .15), .0024, (140, 24, 44), .5, lambda P: one(P, 'chest'), square, .01)
    emit(pk, 'him', 'cloth', trousers, (-.2, .02, -.16), (.2, 1.13, .16), .0125, (19, 19, 23), .82, lambda P: leg_w(P, JM, one(P, 'pelvis')), fm)
    def sw(P): W = torso_w(P[:, 1], JM); return np.where((ln(P - JM['wL']) < .08)[:, None], one(P, 'faL'), np.where((ln(P - JM['wR']) < .08)[:, None], one(P, 'faR'), W))
    vis = lambda p: smax(shirt(p), np.where((p[..., 1] < 1.10), 1.10 - p[..., 1], -1), .002)
    P, N, T = mesh(vis, (-.42, 1.09, -.17), (.58, 1.73, .43), .0070)
    v = (ln(P - JM['wL']) < .09) | (ln(P - JM['wR']) < .09) | ((P[:, 2] > .0) & (np.abs(P[:, 0]) < .085)) | ((P[:, 1] > 1.61) & (ln((P - V(0, 0, -.015)) * V(1, 0, 1)) < .078)); T = T[v[T].all(1)]
    y = P[:, 1]; studs = np.zeros(len(P)); u = np.unique(T)
    remap = np.full(len(P), 0); remap[u] = np.arange(len(u)); P, N, T = P[u], N[u], remap[T]
    pk.add('him', 'cloth', P, N, T, col=lin(WHITE), rough=.7, occ=ao(fm, P, N, .05) * .3 + .7, W=sw(P))
    emit(pk, 'him', 'cloth', tie, (-.07, 1.595, .02), (.07, 1.675, .09), .0036, SATIN, .28, lambda P: one(P, 'chest'), lambda p: tie(p), .02)
    emit(pk, 'him', 'skin', neck_m, (-.08, 1.60, -.10), (.08, 1.79, .07), .0062, tuple(np.array(H.HIM['skin']) * .96), .6, lambda P: head_w(P, JM, one(P, 'chest')), fm)
    for S, sg in (('L', 1), ('R', -1)): emit(pk, 'him', 'gloss', shoe_m(sg), (sg * .092 - .065, -.01, -.10), (sg * .092 + .065, .15, .225), .0074, (12, 11, 13), .22, lambda P: one(P, 'ft' + S), shoe_m(sg), .03)

def build_hands(pk):
    hs = [('him', 'L', hand(JM['wL'], JM['eL'], hdir(.42, .84, .12), V(-.10, -.12, 1.), True, (.55, .65, .7, .75), .5)), ('him', 'R', hand(JM['wR'], JM['eR'], hdir(.42, .03, .84), hdir(.86, 0, -.50), False, (.42, .40, .40, .42), .2)),
          ('her', 'R', hand(JW['wR'], JW['eR'], wdir(.86, .46, -.10), wdir(-.05, -.05, -1.), False, (.50, .55, .6, .65), .5, .86)), ('her', 'L', hand(JW['wL'], JW['eL'], wdir(.13, .02, -.99), V(0, -1, .04), True, (.30, .32, .36, .42), .1, .86))]
    for who, S, (f, lo, hi) in hs:
        c = H.HIM['skin'] if who == 'him' else H.HER['skin']
        emit(pk, who, 'skin', f, lo, hi, .0056 if who == 'him' else .0050, c, .55, lambda P: one(P, 'ha' + S), f, .02, 5e-4)

def build_her(pk, s, Hw):
    BURG = (104, 15, 32)
    # her
    fw = lambda p: np.minimum.reduce([torso_w_(p), sL_(p), sR_(p), H.skull((p - Hw) / s, H.HER) * s])
    ws = lambda P: head_w(P, JW, arm_w(P, JW, torso_w(P[:, 1], JW), torso_w_, dict(L=sL_, R=sR_), .8))
    emit(pk, 'her', 'skin', skin_w, (-.56, 1.16, -.16), (.42, 1.72, .40), .0086, H.HER['skin'], .52, ws, fw, .06)
    emit(pk, 'her', 'velvet', bodice, (-.30, 1.02, -.17), (.30, 1.46, .26), .0078, BURG, .46, ws, fw, .06)
    emit(pk, 'her', 'gold', ribbon, (-.15, 1.04, -.12), (.15, 1.09, .12), .0046, (206, 160, 88), .30, lambda P: torso_w(P[:, 1], JW), lambda p: torso_w_(p), .02)
    for S, sg in (('L', 1), ('R', -1)):
        emit(pk, 'her', 'gold', shoe_w(sg), (sg * .065 - .05, -.01, -.09), (sg * .065 + .05, .13, .15), .0054, (206, 160, 88), .30, lambda P: one(P, 'ft' + S), shoe_w(sg), .02)
        emit(pk, 'her', 'skin', foot_w(sg), (sg * .065 - .07, 0, -.10), (sg * .065 + .07, .46, .10), .0110, H.HER['skin'], .55, lambda P: np.stack([ss(.09, .15, P[:, 1]) if b == 'sh' + S else 1 - ss(.09, .15, P[:, 1]) if b == 'ft' + S else 0 * P[:, 0] for b in BONES], 1), foot_w(sg), .03)

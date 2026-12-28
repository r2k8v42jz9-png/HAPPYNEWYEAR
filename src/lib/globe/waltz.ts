import * as THREE from "three";
import type { Rig, V3 } from "./couple";

/**
 * A slow box-turn waltz: four bars of three beats, one full turn, then it meets its own beginning.
 * Everything is a pure function of time, so the loop is exact and any frame can be drawn on its own.
 */
export const BEAT = 0.92, BEATS = 12, LOOP = BEAT * BEATS;
const TAU = Math.PI * 2, UP = new THREE.Vector3(0, 1, 0);
const wrap = (x: number, n: number) => ((x % n) + n) % n;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ── the floor pattern, in beats ── */
const turnAt = (b: number) => { const bar = Math.floor(b / 3), k = b - bar * 3; return ((bar + [0, 0.38, 0.76, 1][k]) * Math.PI) / 2; };
const STEP: [number, number][] = [[0, 0.17], [0.16, 0.03], [0.05, 0.0], [0, -0.17], [-0.16, -0.03], [-0.05, 0.0]];
const spots: [number, number][] = [[0, 0]];
for (let k = 0; k < BEATS; k++) {
  const a = (turnAt(k) + turnAt(k + 1)) / 2, [x, z] = STEP[k % 6], p = spots[k];
  spots.push([p[0] + x * Math.cos(a) + z * Math.sin(a), p[1] - x * Math.sin(a) + z * Math.cos(a)]);
}
const mean = [0, 1].map((i) => spots.slice(0, BEATS).reduce((s, p) => s + p[i], 0) / BEATS);
const spline = (f: (k: number) => number, b: number) => {
  const k = Math.floor(b), t = b - k, a = f(k - 1), c = f(k), d = f(k + 1), e = f(k + 2);
  // B-spline: no corners, so the travel feels weighted
  const u = 1 - t; return (u * u * u * a + (3 * t * t * t - 6 * t * t + 4) * c + (-3 * t * t * t + 3 * t * t + 3 * t + 1) * d + t * t * t * e) / 6;
};
const X = (k: number) => spots[wrap(k, BEATS)][0] - mean[0], Z = (k: number) => spots[wrap(k, BEATS)][1] - mean[1];

export type Pose = { x: number; z: number; yaw: number; rise: number; sway: number };
export function pose(t: number): Pose {
  const b = t / BEAT, bar = wrap(b, 3), six = wrap(b, 6);
  return {
    x: spline(X, b), z: spline(Z, b), yaw: spline(turnAt, b),
    rise: 0.5 - 0.5 * Math.cos(((bar - 0.55) / 3) * TAU),
    sway: Math.sin(((six - 0.9) / 6) * TAU),
  };
}

/* ── feet: planted while they carry weight, lifted between ── */
function foot(t: number, first: 0 | 1, hip: number, reach: number, facing: number, out: { p: THREE.Vector3; yaw: number; lift: number }) {
  const b = t / BEAT, k = Math.floor((b - first) / 2) * 2 + first, u = b - k; // swings during [k, k+1), stands during [k+1, k+2)
  const at = (land: number) => {
    const a = spline(turnAt, land + 0.45) + facing, c = land + 0.62;
    return { x: spline(X, c) + Math.cos(a) * hip + Math.sin(a) * reach, z: spline(Z, c) - Math.sin(a) * hip + Math.cos(a) * reach, a };
  };
  const from = at(k - 1), to = at(k + 1), s = ss(0.02, 0.94, u);
  out.p.set(from.x + (to.x - from.x) * s, 0, from.z + (to.z - from.z) * s);
  const pivot = ss(1.1, 2.0, u) * 0.5 - ss(0.94, 0.02, u) * 0 ;
  const now = spline(turnAt, b) + facing;
  out.yaw = u < 1 ? from.a + (now - from.a) * (0.5 + 0.5 * s) * 1 + (to.a - now) * s : to.a + (now - to.a) * pivot;
  out.lift = u < 1 ? Math.sin(Math.PI * Math.min(1, u / 0.94)) ** 1.4 : 0;
}

const v = (a: V3) => new THREE.Vector3(...a);
const basis = (dir: THREE.Vector3, pole: THREE.Vector3) => {
  const y = dir.clone().normalize(), z = pole.clone().addScaledVector(y, -pole.dot(y)).normalize();
  return new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z);
};
const about = (p: THREE.Vector3, r: THREE.Matrix4) => new THREE.Matrix4().makeTranslation(p).multiply(r).multiply(new THREE.Matrix4().makeTranslation(p.clone().negate()));
const euler = (x: number, y: number, z: number, o: THREE.EulerOrder = "YXZ") => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(x, y, z, o));

class Limb {
  a: number; b: number; r1: THREE.Matrix4; r2: THREE.Matrix4; top: THREE.Vector3; mid: THREE.Vector3; end: THREE.Vector3; pole: THREE.Vector3;
  joint = new THREE.Vector3(); from = new THREE.Vector3(); to = new THREE.Vector3();
  constructor(top: V3, mid: V3, end: V3, pole: V3) {
    this.top = v(top); this.mid = v(mid); this.end = v(end); this.pole = v(pole);
    this.a = this.mid.distanceTo(this.top); this.b = this.end.distanceTo(this.mid);
    this.r1 = basis(this.mid.clone().sub(this.top), this.pole).transpose(); this.r2 = basis(this.end.clone().sub(this.mid), this.pole).transpose();
  }
  /** Two-bone reach. Writes the skin matrices of the upper and lower half. */
  solve(s: THREE.Vector3, w: THREE.Vector3, pole: THREE.Vector3, upper: THREE.Matrix4, lower: THREE.Matrix4) {
    const u = w.clone().sub(s); const L = Math.min(u.length(), (this.a + this.b) * 0.999); u.normalize();
    const x = (this.a ** 2 - this.b ** 2 + L * L) / (2 * L), h = Math.sqrt(Math.max(this.a ** 2 - x * x, 0));
    const p = pole.clone().addScaledVector(u, -pole.dot(u)).normalize();
    this.joint.copy(s).addScaledVector(u, x).addScaledVector(p, h); this.from.copy(s); this.to.copy(w);
    const put = (m: THREE.Matrix4, r: THREE.Matrix4, dir: THREE.Vector3, at: THREE.Vector3, rest: THREE.Vector3) =>
      m.makeTranslation(at).multiply(basis(dir, pole)).multiply(r).multiply(new THREE.Matrix4().makeTranslation(rest.clone().negate()));
    put(upper, this.r1, this.joint.clone().sub(s), s, this.top); put(lower, this.r2, w.clone().sub(this.joint), this.joint, this.mid);
  }
}

class Dancer {
  skin: Record<string, THREE.Matrix4> = {}; bones: THREE.Bone[]; skeleton: THREE.Skeleton;
  arm: Record<"L" | "R", Limb>; leg: Record<"L" | "R", Limb>; j: Record<string, THREE.Vector3> = {};
  constructor(public rig: Rig) {
    this.bones = rig.bones.map((n) => { const b = new THREE.Bone(); b.name = n; b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; this.skin[n] = b.matrixWorld; return b; });
    this.skeleton = new THREE.Skeleton(this.bones, this.bones.map(() => new THREE.Matrix4()));
    const J = rig.joints; for (const k in J) this.j[k] = v(J[k]);
    this.arm = { L: new Limb(J.sL, J.eL, J.wL, J.poleL), R: new Limb(J.sR, J.eR, J.wR, J.poleR) };
    const knee: V3 = [0, 0, 1]; this.leg = { L: new Limb(J.hipL, J.kneeL, J.ankL, knee), R: new Limb(J.hipR, J.kneeR, J.ankR, knee) };
  }
}

export class Waltz {
  him: Dancer; her: Dancer; skirt: Skirt; root = new THREE.Matrix4();
  private place: { him: THREE.Matrix4; her: THREE.Matrix4 };
  constructor(him: Rig, her: Rig, gap: number) {
    this.him = new Dancer(him); this.her = new Dancer(her);
    this.place = { him: new THREE.Matrix4().makeTranslation(0, 0, -gap / 2), her: new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, 0, gap / 2) };
    this.skirt = new Skirt(this, gap);
  }
  couple(p: Pose, out = new THREE.Matrix4()) { return out.makeRotationY(p.yaw).setPosition(p.x, 0, p.z); }

  update(t: number) {
    const p = pose(t), C = this.couple(p, this.root), slow = Math.sin((t / LOOP) * TAU), near = 0.5 - 0.5 * Math.cos((t / LOOP) * TAU * 2);
    const breathe = Math.sin((t / LOOP) * TAU * 3);
    for (const who of ["him", "her"] as const) {
      const d = this[who], m = who === "him", S = d.skin, j = d.j, sg = m ? 1 : -1;
      const base = C.clone().multiply(this.place[who]);
      const drop = m ? -0.026 + 0.026 * p.rise : -0.022 + 0.022 * p.rise;
      base.multiply(new THREE.Matrix4().makeTranslation(sg * p.sway * 0.012, drop, 0));
      S.pelvis.copy(base).multiply(about(j.pelvis, euler(0, sg * p.sway * 0.03, sg * p.sway * -0.022)));
      // he bends towards her a little; she opens slightly back from the waist
      const lean = m ? 0.050 + near * 0.022 : -0.035 - near * 0.012;
      S.chest.copy(S.pelvis).multiply(about(j.chest, euler(lean + breathe * 0.006, sg * p.sway * 0.035, sg * p.sway * -0.050)));
      const nod = m ? 0.17 + 0.05 * near + 0.02 * slow : -0.10 - 0.05 * near + 0.02 * slow;
      const turn = m ? -0.10 + 0.10 * slow : 0.08 + 0.10 * slow;
      S.head.copy(S.chest).multiply(about(j.neck, euler(nod, turn, sg * (p.sway * 0.045 + 0.05 * near))));
      // legs
      for (const s of ["L", "R"] as const) {
        const f = { p: new THREE.Vector3(), yaw: 0, lift: 0 }, side = s === "L" ? 1 : -1;
        const first = ((m ? s === "L" : s === "R") ? 0 : 1) as 0 | 1;
        foot(t, first, side * (m ? 0.088 : 0.062), m ? -0.215 : -0.215, m ? 0 : Math.PI, f);
        const a = j["ank" + s], ball = m ? 0.115 : 0.095, heel = (m ? 0.42 : 0.16) * p.rise * (1 - f.lift) + f.lift * (m ? 0.34 : 0.30);
        const R = new THREE.Matrix4().makeRotationY(f.yaw).multiply(new THREE.Matrix4().makeRotationX(heel));
        // the foot rolls over its ball
        const pivot = new THREE.Vector3(a.x, 0.012, a.z + ball), w = new THREE.Vector3(f.p.x, 0, f.p.z).add(new THREE.Vector3(0, 0.012 + f.lift * 0.028, ball - 0.0).applyMatrix4(new THREE.Matrix4().makeRotationY(f.yaw)));
        const foot4 = S["ft" + s].makeTranslation(w).multiply(R).multiply(new THREE.Matrix4().makeTranslation(pivot.clone().negate()));
        const ankle = a.clone().applyMatrix4(foot4), hip = j["hip" + s].clone().applyMatrix4(S.pelvis);
        const kneeDir = new THREE.Vector3(Math.sin(f.yaw), 0, Math.cos(f.yaw)).multiplyScalar(0.5).add(new THREE.Vector3(0, 0, 1).transformDirection(base).multiplyScalar(0.5));
        d.leg[s].solve(hip, ankle, kneeDir, S["th" + s], S["sh" + s]);
      }
    }
    // hands: the clasp belongs to both; his right rests on her back, her left on his shoulder
    const H = this.him, W = this.her, inv = { him: this.place.him.clone().invert(), her: this.place.her.clone().invert() };
    const clasp = C.clone().multiply(new THREE.Matrix4().makeTranslation(p.sway * 0.012, -0.024 + 0.024 * p.rise + 0.010 * slow, 0)).multiply(about(new THREE.Vector3(0, 1.2, 0), euler(0, p.sway * 0.05, p.sway * -0.045)));
    H.skin.haL.copy(clasp).multiply(this.place.him); W.skin.haR.copy(clasp).multiply(this.place.her);
    H.skin.haR.copy(W.skin.chest).multiply(inv.her).multiply(this.place.him);
    W.skin.haL.copy(H.skin.chest).multiply(inv.him).multiply(this.place.her);
    for (const d of [H, W]) for (const s of ["L", "R"] as const) {
      const S = d.skin, a = d.arm[s];
      a.solve(a.top.clone().applyMatrix4(S.chest), a.end.clone().applyMatrix4(S["ha" + s]), a.pole.clone().transformDirection(S.chest), S["ua" + s], S["fa" + s]);
    }
    // her hair follows a moment later
    const q = pose(t - 0.16), r = pose(t - 0.3), n = W.j.neck, swing = (k: Pose, g: number) => euler(-0.02 * g, (k.yaw - p.yaw) * 0.10 * g, (k.sway - p.sway) * 0.22 * g);
    const hang = W.skin.head.clone().lerp3(W.skin.chest, 0.62);
    for (const d of ["hairA", "hairB"]) if (H.skin[d]) H.skin[d].copy(H.skin.head);
    W.skin.hairA.copy(hang).multiply(about(n, swing(q, 0.5)));
    W.skin.hairB.copy(W.skin.chest.clone().lerp3(hang, 0.25)).multiply(about(n, swing(r, 1)));
    this.skirt.update(t);
    H.skeleton.update(); W.skeleton.update();
  }
}

declare module "three" { interface Matrix4 { lerp3(m: THREE.Matrix4, k: number): THREE.Matrix4 } }
/** Blend two nearby rigid transforms. */
THREE.Matrix4.prototype.lerp3 = function (m: THREE.Matrix4, k: number) {
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p2 = new THREE.Vector3(), q2 = new THREE.Quaternion();
  this.decompose(p, q, s); m.decompose(p2, q2, s); return this.compose(p.lerp(p2, k), q.slerp(q2, k), new THREE.Vector3(1, 1, 1));
};

/** Her skirt: every ring trails the waist by a little more than the one above it, and gives way to his legs. */
const RIM = 132, ROWS = 34, WAIST = 1.064;
class Skirt {
  geometry = new THREE.BufferGeometry(); private P = new Float32Array(RIM * (ROWS + 1) * 3);
  private rest: { x: number; y: number; z: number; v: number; f: number }[] = [];
  constructor(private w: Waltz, private gap: number) {
    // her figure from the ribbon to the hip, then the cloth falls free
    const body = [[0, 0.1185, 0.087, 0], [0.05, 0.137, 0.1, -0.005], [0.1, 0.16, 0.115, -0.012], [0.15, 0.176, 0.13, -0.016]];
    const rnd = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
    for (let i = 0; i <= ROWS; i++) {
      const u = i / ROWS, vv = u ** 1.12;
      for (let k = 0; k < RIM; k++) {
        const th = (k / RIM) * TAU, c = Math.sin(th), s = Math.cos(th); // s>0 is her front
        let a = 0.176, b = 0.13, z = -0.016;
        for (let q = 0; q < 3; q++) if (vv <= body[q + 1][0] && vv >= body[q][0]) { const f = (vv - body[q][0]) / (body[q + 1][0] - body[q][0]); a = body[q][1] + (body[q + 1][1] - body[q][1]) * f; b = body[q][2] + (body[q + 1][2] - body[q][2]) * f; z = body[q][3] + (body[q + 1][3] - body[q][3]) * f; }
        const free = Math.max(0, (vv - 0.12) / 0.88), out = free ** 0.92;
        a += 0.215 * out; b += (s > 0 ? 0.165 : 0.300) * out; z -= 0.02 * out;
        // soft irregular folds, gathered at the waist
        const f = Math.sin(9 * th + 0.7 + 0.5 * Math.sin(2 * th)) * 0.55 + Math.sin(14 * th + 2.1 + 0.7 * Math.sin(3 * th)) * 0.36 + Math.sin(23 * th + rnd(3) * 6) * 0.16;
        const g = 1 + f * (0.012 + 0.125 * free ** 0.8) * ss(0.02, 0.3, vv);
        this.rest.push({ x: a * c * g, y: WAIST - vv * (WAIST - 0.035), z: z + b * s * g, v: vv, f });
      }
    }
    const idx: number[] = [];
    for (let i = 0; i < ROWS; i++) for (let k = 0; k < RIM; k++) { const a = i * RIM + k, b = i * RIM + ((k + 1) % RIM), c = a + RIM, d = b + RIM; idx.push(a, c, b, b, c, d); }
    this.geometry.setAttribute("position", new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage));
    this.geometry.setIndex(idx);
    const n = this.rest.length, tint = new Uint8Array(n * 4), surf = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { tint.set([255, 255, 255, 255], i * 4); surf.set([255, Math.round(255 * Math.min(1, 0.80 + this.rest[i].f * 0.42 * Math.min(1, this.rest[i].v * 3))), 0, 0], i * 4); }
    this.geometry.setAttribute("tint", new THREE.BufferAttribute(tint, 4, true)); this.geometry.setAttribute("surf", new THREE.BufferAttribute(surf, 4, true));
  }
  update(t: number) {
    const { P, rest, w } = this, G = w.her.skin.pelvis.elements, legs: [THREE.Vector3, THREE.Vector3, number, number][] = [], own: [THREE.Vector3, THREE.Vector3, number, number][] = [];
    for (const s of ["L", "R"] as const) {
      const l = w.him.leg[s], h = w.her.leg[s];
      legs.push([l.from, l.joint, 0.100, 0.082], [l.joint, l.to, 0.082, 0.078]);
      own.push([h.from, h.joint, 0.09, 0.088], [h.joint, h.to, 0.088, 0.085]);
    }
    const now = pose(t);
    for (let i = 0; i <= ROWS; i++) {
      const vv = rest[i * RIM].v, q = pose(t - 0.34 * vv ** 1.3), e = pose(t - 0.34 * vv ** 1.3 - 0.05);
      const spin = Math.abs((q.yaw - e.yaw) / 0.05), a = q.yaw + Math.PI, ca = Math.cos(a), sa = Math.sin(a);
      const flare = 1 + (0.05 * spin - 0.02) * vv * vv, hold = ss(0.32, 0.02, vv), trail = 0.55 * vv * vv;
      const cx = q.x + (now.x - q.x) * (1 - trail) , cz = q.z + (now.z - q.z) * (1 - trail), dy = -0.022 + 0.022 * now.rise;
      const wave = 0.010 * vv * vv;
      for (let k = 0; k < RIM; k++) {
        const o = (i * RIM + k) * 3, r = rest[i * RIM + k];
        const lx = r.x * flare, lz = r.z * flare - this.gap / 2;
        const rip = 1 + wave * Math.sin((k / RIM) * TAU * 5 - (t / LOOP) * TAU * 6 + vv * 4) * 1.6;
        let x = cx + (lx * ca * rip + lz * sa), z = cz + (-lx * sa * rip + lz * ca), y = r.y + dy * (1 - vv) + Math.max(0, flare - 1.02) * 0.25 * vv + 0.008 * vv * Math.sin((k / RIM) * TAU * 3 + (t / LOOP) * TAU * 4);
        if (hold > 0) { const X = G[0] * r.x + G[4] * r.y + G[8] * r.z + G[12], Y = G[1] * r.x + G[5] * r.y + G[9] * r.z + G[13], ZZ = G[2] * r.x + G[6] * r.y + G[10] * r.z + G[14]; x += (X - x) * hold; y += (Y - y) * hold; z += (ZZ - z) * hold; }
        const hx = cx - Math.sin(a) * this.gap / 2, hz = cz - Math.cos(a) * this.gap / 2; // her own centre
        if (vv > 0.06) {
          // out from her knees
          if (vv > 0.2) for (const [A, B, ra, rb] of own) { const [d, px, pz, rr] = near(x, y, z, A, B, ra, rb); if (d < rr + 0.03) { const ox = x - hx, oz = z - hz, L = Math.hypot(ox, oz) || 1, m = soft(rr - d, 0.03) * ss(0.2, 0.4, vv); x += (ox / L) * m; z += (oz / L) * m; } void px; void pz; }
          // in from his
          for (const [A, B, ra, rb] of legs) {
            const [d, px, pz, rr] = near(x, y, z, A, B, ra, rb); const ox = hx - px, oz = hz - pz, L = Math.hypot(ox, oz) || 1, inward = ((x - px) * ox + (z - pz) * oz) / L, across = Math.sqrt(Math.max(0, d * d - inward * inward));
            const side = ss(rr + 0.05, rr * 0.35, across), want = Math.sqrt(Math.max(0, rr * rr - Math.min(across, rr) ** 2)) + 0.004;
            if (side > 0 && inward < want + 0.03) { const m = soft(want - inward, 0.03) * side; x += (ox / L) * m; z += (oz / L) * m; }
          }
        }
        P[o] = x; P[o + 1] = Math.max(0.012, y); P[o + 2] = z;
      }
    }
    this.geometry.attributes.position.needsUpdate = true; this.geometry.computeVertexNormals();
  }
}
const soft = (d: number, k: number) => (d <= -k ? 0 : d >= k ? d : ((d + k) * (d + k)) / (4 * k));
function near(x: number, y: number, z: number, A: THREE.Vector3, B: THREE.Vector3, ra: number, rb: number): [number, number, number, number] {
  const dy = B.y - A.y, t = Math.min(1, Math.max(0, (y - A.y) / (Math.abs(dy) < 1e-4 ? 1e-4 : dy))), px = A.x + (B.x - A.x) * t, pz = A.z + (B.z - A.z) * t;
  return [Math.hypot(x - px, z - pz), px, pz, ra + (rb - ra) * t];
}
void UP;

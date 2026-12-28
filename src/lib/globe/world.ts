import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** The glass is a sphere of radius R around MID; the snow lies at y = 0. */
export const R = 1.55, MID = 0.93;
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const C = (h: string) => new THREE.Color(h);

/** Soft boxes in a dark room: what the gold, glass and satin reflect. */
export function studio(r: THREE.WebGLRenderer) {
  const s = new THREE.Scene(); s.background = C("#0b0709");
  const box = (w: number, h: number, p: [number, number, number], c: string, k: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m);
  };
  box(5, 4, [-6, 5, 5], "#ffd7a3", 9); box(1.2, 7, [7, 2, 3], "#a9c0ff", 5); box(6, 2, [2, 6, -6], "#7f9cff", 4); box(9, 1, [0, -1.4, 8], "#ff9a6a", 1.6); box(2, 2, [-7, -1, -4], "#a03040", 3);
  const g = new THREE.PMREMGenerator(r), t = g.fromScene(s, 0.02).texture; g.dispose(); return t;
}

function paint(g: THREE.BufferGeometry, f: (x: number, y: number, z: number) => THREE.Color) {
  const n = g.index ? g.toNonIndexed() : g, p = n.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const k = f(p.getX(i), p.getY(i), p.getZ(i)); c.set([k.r, k.g, k.b], i * 3); }
  n.setAttribute("color", new THREE.BufferAttribute(c, 3)); n.deleteAttribute("uv"); n.computeVertexNormals(); return n;
}

/** A snow-laden spruce: drooping tiers, each carrying its own drift. */
function spruce(h: number, tips: THREE.Vector3[] | null) {
  const parts: THREE.BufferGeometry[] = [], tiers = Math.round(7 + h * 3), green = C("#16302c"), deep = C("#0b1a1b"), snow = C("#e9eef8");
  const trunk = paint(new THREE.CylinderGeometry(h * 0.018, h * 0.03, h * 0.16, 7).translate(0, h * 0.06, 0), () => C("#2b1a14")); parts.push(trunk);
  for (let i = 0; i < tiers; i++) {
    const k = i / tiers, y = h * (0.1 + 0.8 * k), rad = h * 0.25 * (1 - k) ** 0.85 + h * 0.012, up = (h * 1.9) / tiers, n = 11, turn = rnd() * 6;
    for (const layer of [0, 1]) {
      const v: number[] = [], rr = rad * (layer ? 0.86 : 1), lift = layer ? h * 0.012 : 0, tone = layer ? snow : green;
      const pt = (j: number) => { const a = (j / (n * 2)) * Math.PI * 2 + turn, tip = j % 2 === 0, q = rr * (tip ? 1 + 0.16 * Math.sin(j * 5.1 + i) : layer ? 0.62 : 0.72); return [Math.cos(a) * q, y - (tip ? h * 0.035 : 0) + lift - (layer ? 0 : 0), Math.sin(a) * q]; };
      for (let j = 0; j < n * 2; j++) { const a = pt(j), b = pt((j + 1) % (n * 2)); v.push(0, y + up * 0.62 + lift, 0, ...b, ...a); if (!layer) v.push(0, y + up * 0.1, 0, ...a, ...b); if (!layer && tips && j % 4 === 0) tips.push(new THREE.Vector3(...(a as [number, number, number]))); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
      parts.push(paint(g, (x, yy, z) => { const e = Math.hypot(x, z) / rad; return layer ? tone.clone().multiplyScalar(0.8 + 0.2 * e) : deep.clone().lerp(tone, Math.min(1, e)); }));
    }
  }
  return mergeGeometries(parts.map((p) => { const q = p.clone(); q.deleteAttribute("uv"); return q; }));
}

function cottage() {
  const wood = C("#4a2a20"), dark = C("#2a1613"), snow = C("#cfd6e6"), lit = C("#ffb95e").multiplyScalar(2.6), add: THREE.BufferGeometry[] = [], glow: THREE.BufferGeometry[] = [];
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, c: THREE.Color, to = add) => to.push(paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), () => c));
  box(0.44, 0.26, 0.32, 0, 0.13, 0, wood);
  for (let i = 0; i < 6; i++) box(0.446, 0.004, 0.326, 0, 0.03 + i * 0.043, 0, dark);
  const roof = (w: number, h: number, d: number, y: number, c: THREE.Color) => { const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.quadraticCurveTo(-w / 4, h * 0.42, 0, h); s.quadraticCurveTo(w / 4, h * 0.42, w / 2, 0); s.closePath(); add.push(paint(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 6 }).translate(0, y, -d / 2).rotateY(Math.PI / 2), () => c)); };
  roof(0.40, 0.21, 0.46, 0.25, dark); roof(0.42, 0.225, 0.49, 0.268, snow);
  box(0.07, 0.2, 0.07, 0.12, 0.42, -0.03, C("#5b3a33")); box(0.085, 0.03, 0.085, 0.12, 0.525, -0.03, snow);
  for (const x of [-0.12, 0.12]) { box(0.085, 0.095, 0.01, x, 0.14, 0.161, lit, glow); box(0.1, 0.012, 0.03, x, 0.09, 0.168, snow); box(0.006, 0.095, 0.016, x, 0.14, 0.162, dark); box(0.085, 0.006, 0.016, x, 0.14, 0.162, dark); }
  box(0.08, 0.15, 0.012, 0, 0.075, 0.161, C("#6b1c26")); box(0.01, 0.08, 0.08, 0.221, 0.14, 0, lit, glow);
  return { solid: mergeGeometries(add), glow: mergeGeometries(glow) };
}

export function glowTexture(size = 64, power = 2) {
  const cv = document.createElement("canvas"); cv.width = cv.height = size; const x = cv.getContext("2d")!, g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (let i = 0; i <= 10; i++) g.addColorStop(i / 10, `rgba(255,255,255,${(1 - i / 10) ** power})`);
  x.fillStyle = g; x.fillRect(0, 0, size, size); return new THREE.CanvasTexture(cv);
}

/** Everything that lives behind the glass, apart from the two of them. `time` runs 0..1 over one loop. */
export function winter(time: { value: number }, scale: { value: number }) {
  const g = new THREE.Group(), glow = glowTexture(), std = (o: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(o);

  // night sky on the far side of the glass
  g.add(new THREE.Mesh(new THREE.SphereGeometry(R * 0.995, 48, 32).translate(0, MID, 0), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { time },
    vertexShader: "varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `varying vec3 p; uniform float time;
      float h(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453); }
      void main(){ vec3 d = normalize(p - vec3(0.,${MID.toFixed(2)},0.)); float y = p.y;
        vec3 c = mix(vec3(.17,.11,.15), vec3(.040,.055,.125), smoothstep(-.1,1.35,y)); c = mix(c, vec3(.012,.016,.045), smoothstep(1.2,2.45,y));
        c += vec3(.20,.105,.07)*exp(-pow(max(y,0.)/.42,2.)); // village light on the horizon
        c += vec3(.16,.19,.30)*exp(-dot(d-normalize(vec3(.42,.52,-.85)),d-normalize(vec3(.42,.52,-.85)))/.16);
        vec2 q = vec2(atan(d.x,-d.z)*17., d.y*17.); vec2 i = floor(q), f = fract(q)-.5; float r = h(i);
        vec2 o = vec2(h(i+3.)-.5,h(i+7.)-.5)*.6; float s = smoothstep(.075,.0,length(f-o))*step(.62,r)*smoothstep(.7,1.3,y);
        c += vec3(1.,.88,.68)*s*(.55+.45*sin(6.2832*(time*floor(2.+r*6.)+r*9.)));
        gl_FragColor = vec4(c,1.); }`,
  })));

  // snow field: level where they dance, drifting up towards the glass
  const rings = 34, seg = 96, v: number[] = [0, 0, 0], idx: number[] = [];
  for (let i = 1; i <= rings; i++) for (let k = 0; k < seg; k++) {
    const a = (k / seg) * Math.PI * 2, q = i / rings, rad = q * 1.36, e = Math.max(0, (rad - 0.72) / 0.6);
    const y = e * e * (0.13 + 0.05 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 5)) + 0.004 * Math.sin(a * 7 + rad * 21) * Math.min(1, rad * 2) + 0.012 * e * Math.sin(a * 13 + rad * 9);
    const lim = Math.sqrt(R * R - (y - MID) ** 2) * 0.997, rr = Math.min(rad, lim); v.push(Math.cos(a) * rr, y, Math.sin(a) * rr);
    const o = 1 + (i - 1) * seg, n = (k + 1) % seg;
    if (i === 1) idx.push(0, 1 + n, 1 + k); else idx.push(o - seg + k, o - seg + n, o + k, o - seg + n, o + n, o + k);
  }
  const field = new THREE.BufferGeometry(); field.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); field.setIndex(idx); field.computeVertexNormals();
  const snowMat = std({ color: "#d3daea", roughness: 0.82 });
  snowMat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = position;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vW; float hs(vec2 q){ return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5453); }")
      .replace("#include <color_fragment>", "#include <color_fragment>\nfloat rr = length(vW.xz); float tr = sin(rr*58. + atan(vW.x,vW.z)*3.)*.5+.5; diffuseColor.rgb *= 1. - .07*tr*smoothstep(.62,.3,rr) - .05*hs(floor(vW.xz*170.));")
      .replace("#include <opaque_fragment>", "vec2 cell = floor(vW.xz*85.); float sp = step(.972, hs(cell)) * smoothstep(.45,.1,length(fract(vW.xz*85.)-.5)); outgoingLight += sp * vec3(1.,.93,.8) * pow(.5+.5*sin(hs(cell+9.)*40. + dot(cameraPosition.xz, vec2(9.,7.))),6.) * 1.3;\n#include <opaque_fragment>");
  };
  const ground = new THREE.Mesh(field, snowMat); ground.receiveShadow = true; g.add(ground);

  // spruces, kept to the back and sides so nothing stands between you and them
  const tips: THREE.Vector3[] = [], treeMat = std({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), trees: THREE.BufferGeometry[] = [];
  for (const [deg, rad, h, lit] of [[178, 1.14, 1.5, 0], [152, 1.16, 1.2, 1], [205, 1.1, 1.28, 1], [128, 1.2, 0.92, 0], [232, 1.2, 0.84, 0], [107, 1.17, 0.66, 1], [165, 0.98, 0.72, 0], [262, 1.21, 0.56, 0], [83, 1.22, 0.44, 0]] as const) {
    const a = (deg * Math.PI) / 180, own: THREE.Vector3[] = [], m = new THREE.Matrix4().makeRotationY(rnd() * 6).setPosition(Math.sin(a) * rad, 0.03, Math.cos(a) * rad);
    trees.push(spruce(h, lit ? own : null).applyMatrix4(m)); tips.push(...own.map((p) => p.applyMatrix4(m)));
  }
  const wood = new THREE.Mesh(mergeGeometries(trees), treeMat); wood.castShadow = wood.receiveShadow = true; g.add(wood);
  const c = cottage(), home = new THREE.Matrix4().makeRotationY(0.62).setPosition(-0.86, 0.05, -0.62), plain = std({ vertexColors: true, roughness: 0.8 });
  const house = new THREE.Mesh(c.solid.applyMatrix4(home), plain); house.castShadow = house.receiveShadow = true; g.add(house, new THREE.Mesh(c.glow.applyMatrix4(home), new THREE.MeshBasicMaterial({ vertexColors: true })));

  // two street lamps
  const iron = std({ color: "#1a1416", roughness: 0.45, metalness: 0.7 }), pane = new THREE.MeshBasicMaterial({ color: C("#ffc274").multiplyScalar(3) }), lampAt = [[1.0, 0.24], [-1.04, 0.22]] as const, bulbs: THREE.Vector3[] = [];
  for (const [x, z] of lampAt) {
    const post = mergeGeometries([new THREE.CylinderGeometry(0.009, 0.014, 0.74, 8).translate(0, 0.37, 0), new THREE.CylinderGeometry(0.026, 0.036, 0.06, 8).translate(0, 0.05, 0), new THREE.CylinderGeometry(0.02, 0.012, 0.03, 8).translate(0, 0.73, 0), new THREE.ConeGeometry(0.05, 0.05, 6).translate(0, 0.875, 0), new THREE.SphereGeometry(0.009, 8, 6).translate(0, 0.905, 0)]);
    const m = new THREE.Mesh(post, iron); m.position.set(x, 0.03, z); m.castShadow = true; const l = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.024, 0.1, 6), pane); l.position.set(x, 0.825, z);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 6, 0, 6.3, 0, 1.2).scale(1, 0.42, 1), snowMat); cap.position.set(x, 0.905, z); g.add(m, l, cap); bulbs.push(l.position.clone());
    const p = new THREE.PointLight("#ffab5c", 0.9, 2.2, 1.8); p.position.set(x * 0.95, 0.84, z + 0.05); g.add(p);
  }

  // garlands of small lights, strung between the trees and lamps like the ones in their photographs
  const wire: number[] = [], beads: THREE.Vector3[] = [];
  const hang = (a: THREE.Vector3, b: THREE.Vector3, sag: number, n: number) => { let q = a; for (let i = 0; i <= n * 3; i++) { const t = i / (n * 3), p = a.clone().lerp(b, t); p.y -= sag * 4 * t * (1 - t); if (i) wire.push(...q.toArray(), ...p.toArray()); if (i % 3 === 0) beads.push(p); q = p; } };
  const L1 = bulbs[1].clone().setY(0.9), L2 = bulbs[0].clone().setY(0.9), T1 = new THREE.Vector3(-0.5, 1.42, -1.02), T2 = new THREE.Vector3(0.56, 1.36, -1.0);
  hang(L1, T1, 0.16, 11); hang(T1, T2, 0.2, 12); hang(T2, L2, 0.16, 11);
  const line = new THREE.BufferGeometry(); line.setAttribute("position", new THREE.Float32BufferAttribute(wire, 3)); g.add(new THREE.LineSegments(line, new THREE.LineBasicMaterial({ color: "#1b1214", transparent: true, opacity: 0.8 })));

  // every small glow in one draw: x size, y phase, z brightness
  const P: number[] = [], K: number[] = [], S: number[] = [], put = (p: THREE.Vector3, col: THREE.Color, size: number, k: number) => { P.push(p.x, p.y, p.z); K.push(col.r, col.g, col.b); S.push(size, rnd(), k); };
  for (const p of beads) { put(p, C("#ffc67a"), 0.05, 1.5); put(p, C("#fff0cf"), 0.018, 2.4); }
  tips.forEach((p, i) => { if (i % 2 === 0) put(p, C(i % 6 === 0 ? "#ff7a5c" : "#ffc67a"), 0.042, 1.1); });
  for (const p of bulbs) { put(p, C("#ff9d4a"), 0.62, 0.5); put(p, C("#ffd9a0"), 0.2, 0.9); }
  put(new THREE.Vector3(-0.78, 0.2, -0.45), C("#ff9340"), 0.55, 0.34);
  const moon = new THREE.Vector3(0.60, 1.86, -0.95); put(moon, C("#9db6ff"), 1.0, 0.32); put(moon, C("#dfe6ff"), 0.36, 0.55);
  const pts = new THREE.BufferGeometry(); pts.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); pts.setAttribute("tone", new THREE.Float32BufferAttribute(K, 3)); pts.setAttribute("s", new THREE.Float32BufferAttribute(S, 3));
  g.add(new THREE.Points(pts, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time, scale, map: { value: glow } },
    vertexShader: "attribute vec3 tone, s; uniform float time, scale; varying vec3 c; void main(){ vec4 m = modelViewMatrix*vec4(position,1.); c = tone*s.z*(.8+.2*sin(6.2832*(time*floor(2.+s.y*5.)+s.y))); gl_Position = projectionMatrix*m; gl_PointSize = s.x*scale/-m.z; }",
    fragmentShader: "uniform sampler2D map; varying vec3 c; void main(){ gl_FragColor = vec4(c*texture2D(map,gl_PointCoord).a,1.); }",
  })));
  const disc = new THREE.Mesh(new THREE.SphereGeometry(0.07, 24, 16), new THREE.MeshBasicMaterial({ color: C("#eef1ff").multiplyScalar(1.5) })); disc.position.copy(moon); g.add(disc);

  // snowfall and little golden stars, both on whole-number cycles so the loop never jumps
  const flake: number[] = [], extra: number[] = [], N = 1100;
  for (let i = 0; i < N; i++) { flake.push(rnd(), rnd(), rnd()); extra.push(rnd(), i / N, i % 13 === 0 ? 1 : 0); }
  const fall = new THREE.BufferGeometry(); fall.setAttribute("position", new THREE.Float32BufferAttribute(flake, 3)); fall.setAttribute("e", new THREE.Float32BufferAttribute(extra, 3));
  const amount = { value: 0.5 };
  const snow = new THREE.Points(fall, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { time, scale, amount },
    vertexShader: `attribute vec3 e; uniform float time, scale, amount; varying vec4 c; varying float star; varying float turn;
      void main(){ star = e.z; float k = star > .5 ? 1. : 1. + floor(e.x*2.99); float u = fract(position.y - time*k);
        float ro = sqrt(position.x)*1.46, a = 6.2832*(position.z + time*(ro < .8 ? 1. : 0.) ) + .5*sin(6.2832*(u*1. + e.x));
        float y = mix(2.46, .0, u); vec3 p = vec3(sin(a)*ro, y, cos(a)*ro); p.x += .05*sin(6.2832*(time*2. + e.x*7.)); p.z += .05*cos(6.2832*(time*2. + e.x*5.));
        float edge = length(p - vec3(0.,${MID.toFixed(2)},0.)); float vis = smoothstep(${(R * 0.985).toFixed(3)}, ${(R * 0.9).toFixed(3)}, edge) * step(e.y, amount) * smoothstep(0.,.03,1.-u);
        vec4 m = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*m; float sz = star > .5 ? .040 + .030*e.x : .010 + .026*pow(e.x,3.);
        gl_PointSize = vis > .0 ? max(sz*scale/-m.z, 1.6) : 0.; turn = 6.2832*(e.x + time*(e.x > .5 ? 1. : -1.));
        float tw = .55 + .45*sin(6.2832*(time*(3.+floor(e.x*5.)) + position.z)); vec3 warm = mix(vec3(.74,.82,1.), vec3(1.,.9,.74), smoothstep(-.6,.6,-p.x));
        c = star > .5 ? vec4(vec3(1.5,1.02,.42)*tw, tw*.55)*vis : vec4(warm, 1.)*vis*(.35 + .6*e.x); }`,
    fragmentShader: `varying vec4 c; varying float star, turn; void main(){ vec2 q = gl_PointCoord*2. - 1.; float a;
      if (star > .5) { float s = sin(turn), k = cos(turn); q = mat2(k,-s,s,k)*q; float an = atan(q.x,q.y), r = length(q); float m = cos(mod(an,1.25664)-.62832); a = smoothstep(.05,-.05, r*mix(1.,1.9,smoothstep(.809,1.,m)) - .85*1.); a = max(a, .22*pow(max(0.,1.-r),2.)); }
      else a = smoothstep(1.,.25,length(q)); if (a < .01) discard; gl_FragColor = c*a; }`,
  }));
  snow.frustumCulled = false; snow.renderOrder = 5; g.add(snow);
  return { group: g, amount };
}

/** Burgundy lacquer and antique gold. */
export function plinth() {
  const g = new THREE.Group(), lathe = (p: [number, number][], n = 96) => new THREE.LatheGeometry([...p].reverse().map(([x, y]) => new THREE.Vector2(x, y)), n);
  const gold = new THREE.MeshStandardMaterial({ color: "#b98d47", metalness: 1, roughness: 0.3 }), lacquer = new THREE.MeshPhysicalMaterial({ color: "#3d0a15", roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.12 });
  const age = (m: THREE.MeshStandardMaterial) => { m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvW = position;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vW;").replace("#include <roughnessmap_fragment>", "float ag = sin(vW.x*31.+sin(vW.z*23.)*2.)*sin(vW.z*37.+vW.y*61.)*.5+.5; float roughnessFactor = roughness + .16*ag; diffuseColor.rgb *= mix(vec3(1.), vec3(.62,.5,.42), ag*.55);"); }; };
  age(gold);
  const ring = (r: number, y: number, t: number) => new THREE.TorusGeometry(r, t, 14, 110).rotateX(Math.PI / 2).translate(0, y, 0);
  const curve = (pts: [number, number][]) => new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(34).map((p) => [p.x, p.y] as [number, number]);
  g.add(new THREE.Mesh(lathe([[0, -0.02], [1.2, -0.02], ...curve([[1.235, -0.1], [1.205, -0.2], [1.23, -0.32], [1.34, -0.43], [1.4, -0.48]]), [1.405, -0.52], [0, -0.52]]), lacquer));
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0195, 12, 8), gold, 150), m = new THREE.Matrix4();
  for (let i = 0; i < 150; i++) { const a = (i / 150) * Math.PI * 2; beads.setMatrixAt(i, m.makeTranslation(Math.sin(a) * 1.268, -0.135, Math.cos(a) * 1.268)); }
  g.add(beads, new THREE.Mesh(mergeGeometries([ring(1.225, -0.045, 0.042), ring(1.232, -0.095, 0.014), ring(1.245, -0.178, 0.016), ring(1.36, -0.45, 0.016), ring(1.415, -0.5, 0.034), lathe([[1.38, -0.5], [1.44, -0.52], [1.45, -0.565], [1.42, -0.59], [0, -0.59]])].map((q) => { const n = q.index ? q.toNonIndexed() : q; return n; })), gold));
  // a laurel in relief round the front, meeting at a small heart
  const leaf = new THREE.SphereGeometry(1, 10, 6).scale(0.036, 0.0135, 0.008), leaves = new THREE.InstancedMesh(leaf, gold, 88), q = new THREE.Object3D(); let n = 0;
  for (const side of [-1, 1]) for (let i = 0; i < 22; i++) for (const up of [-1, 1]) { const a = side * (0.13 + i * 0.05), y = -0.285 + up * 0.019, rad = 1.222; q.position.set(Math.sin(a) * rad, y, Math.cos(a) * rad); q.rotation.set(0, a, side * up * 0.55, "YXZ"); q.scale.setScalar(1 - i * 0.012); q.updateMatrix(); leaves.setMatrixAt(n++, q.matrix); }
  const hs = new THREE.Shape(); hs.moveTo(0, -0.045); hs.bezierCurveTo(-0.075, 0.005, -0.045, 0.062, 0, 0.026); hs.bezierCurveTo(0.045, 0.062, 0.075, 0.005, 0, -0.045);
  const heart = new THREE.Mesh(new THREE.ExtrudeGeometry(hs, { depth: 0.006, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.01, bevelSegments: 5 }).translate(0, -0.285, 1.212), gold); g.add(leaves, heart);
  return g;
}

/** Looks through the ball at the already drawn interior: bends it, tints the edge, adds reflections front and back. */
export function glass(view: { value: THREE.Texture | null }, size: { value: THREE.Vector2 }) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(R, 96, 64).translate(0, MID, 0), new THREE.ShaderMaterial({
    uniforms: { view, size, bend: { value: new THREE.Vector2() } }, transparent: true,
    vertexShader: "varying vec3 n, w, vn; void main(){ n = normalize(position - vec3(0.," + MID.toFixed(2) + ",0.)); w = (modelMatrix*vec4(position,1.)).xyz; vn = normalize(normalMatrix*n); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
    fragmentShader: `uniform sampler2D view; uniform vec2 size; uniform vec2 bend; varying vec3 n, w, vn;
      float pane(vec3 r, vec3 dir, float wx, float wy, float soft){ vec3 z = normalize(dir), x = normalize(cross(vec3(0.,1.,0.),z)), y = cross(z,x); float k = dot(r,z); if (k < .05) return 0.; vec2 q = vec2(dot(r,x),dot(r,y))/k; vec2 e = smoothstep(vec2(wx,wy)+soft, vec2(wx,wy)-soft, abs(q)); return e.x*e.y; }
      vec3 room(vec3 r){ vec3 c = mix(vec3(.030,.014,.018), vec3(.05,.04,.06), r.y*.5+.5);
        float a = pane(r, vec3(-1.02,.98,.30), .30,.36,.06); vec3 z = normalize(vec3(-1.02,.98,.30)), x = normalize(cross(vec3(0.,1.,0.),z)); float bar = smoothstep(.012,.03,abs(dot(r,x)/dot(r,z)))*smoothstep(.012,.03,abs(dot(r,cross(z,x))/dot(r,z)));
        c += vec3(1.,.80,.56)*1.9*a*bar; c += vec3(.62,.74,1.)*1.7*pane(r, vec3(.95,.18,.42), .07,.75,.06); c += vec3(.5,.62,1.)*.8*pane(r, vec3(.3,.9,-.6),.7,.2,.2); return c; }
      void main(){ vec3 N = normalize(n), V = normalize(cameraPosition - w); float f = max(dot(N,V),0.), rim = sqrt(max(0.,1.-f*f)); vec2 uv = gl_FragCoord.xy/size;
        vec2 dir = normalize(vn).xy; float k = .055*rim*rim + .62*pow(rim,18.); vec3 c;
        c.r = texture2D(view, uv - dir*bend*k*(1.-.07*rim)).r; c.g = texture2D(view, uv - dir*bend*k).g; c.b = texture2D(view, uv - dir*bend*k*(1.+.07*rim)).b;
        c *= mix(vec3(1.), vec3(.42,.40,.50), pow(rim,7.)); float F = .035 + .965*pow(1.-f,4.6);
        vec3 r = reflect(-V,N); c += room(r)*min(1.,F*1.25 + .05);
        vec3 r2 = reflect(-V,-N*vec3(-1.,-1.,1.)); c += room(vec3(-r.x,-r.y,r.z))*.018*(.2+rim); // the far wall answers, upside down
        c += (vec3(1.,.66,.36)*smoothstep(.2,-1.,dir.x) + vec3(.42,.56,1.)*smoothstep(-.2,1.,dir.x))*.42*smoothstep(.93,.995,rim)*(.45+.55*smoothstep(-.6,.8,dir.y));
        gl_FragColor = vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  return m as THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
}

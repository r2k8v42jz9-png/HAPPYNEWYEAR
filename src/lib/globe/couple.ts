import * as THREE from "three";
import { gunzipSync } from "three/examples/jsm/libs/fflate.module.js";

type Part = { who: "him" | "her"; mat: string; n: number; t: number; lo: number[]; rng: number[]; p: number; nn: number; c?: number; ra: number; uv?: number; si?: number; sw?: number; b?: number; i: number; wide: number };
export type V3 = [number, number, number];
export type Rig = { joints: Record<string, V3>; bones: string[] };
export type Sculpture = { gap: number; him: Rig; her: Rig; parts: { who: "him" | "her"; mat: string; geometry: THREE.BufferGeometry }[] };

/** Unpacks the file written by tools/globe/sculpt.py: byte planes of differences, gzipped. */
export function unpack(zip: ArrayBuffer): Sculpture {
  const all = gunzipSync(new Uint8Array(zip)), size = new DataView(all.buffer, all.byteOffset).getUint32(0, true);
  const meta = JSON.parse(new TextDecoder().decode(all.subarray(4, 4 + size))) as { parts: Part[]; him: Rig; her: Rig; gap: number };
  const at = 4 + size;
  const read = <T extends Uint8Array | Int8Array | Uint16Array | Uint32Array>(out: T, o: number, n: number, k: number): T => {
    const w = out.BYTES_PER_ELEMENT, len = n * k, base = at + o;
    for (let c = 0; c < k; c++) for (let i = 0, v = 0; i < n; i++) {
      const j = base + c * n + i; let d = all[j];
      if (w > 1) d |= all[j + len] << 8;
      if (w > 2) d |= (all[j + 2 * len] << 16) | (all[j + 3 * len] << 24);
      v = (v + d) | 0; out[i * k + c] = v;
    }
    return out;
  };
  const parts = meta.parts.map((m) => {
    const g = new THREE.BufferGeometry(), n = m.n;
    const q = read(new Uint16Array(n * 3), m.p, n, 3), P = new Float32Array(n * 3);
    for (let i = 0; i < P.length; i++) P[i] = m.lo[i % 3] + (q[i] / 65535) * m.rng[i % 3];
    g.setAttribute("position", new THREE.BufferAttribute(P, 3));
    const nn = read(new Int8Array(n * 3), m.nn, n, 3), N = new Float32Array(n * 3);
    for (let i = 0; i < N.length; i++) N[i] = nn[i] / 127;
    g.setAttribute("normal", new THREE.BufferAttribute(N, 3));
    const ra = read(new Uint8Array(n * 2), m.ra, n, 2), C = new Uint8Array(n * 4).fill(255), O = new Uint8Array(n * 4);
    const c = m.c === undefined ? null : read(new Uint8Array(n * 3), m.c, n, 3);
    for (let i = 0; i < n; i++) {
      if (c) for (let k = 0; k < 3; k++) C[i * 4 + k] = c[i * 3 + k];
      O[i * 4] = ra[i * 2]; O[i * 4 + 1] = ra[i * 2 + 1];
    }
    g.setAttribute("tint", new THREE.BufferAttribute(C, 4, true));
    g.setAttribute("surf", new THREE.BufferAttribute(O, 4, true));
    if (m.uv !== undefined) g.setAttribute("uv", new THREE.BufferAttribute(read(new Uint16Array(n * 2), m.uv, n, 2), 2, true));
    const si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4);
    if (m.si !== undefined && m.sw !== undefined) { read(si, m.si, n, 4); read(sw, m.sw, n, 4); }
    else for (let i = 0; i < n; i++) { si[i * 4] = m.b ?? 0; sw[i * 4] = 255; }
    g.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4, true));
    g.setIndex(new THREE.BufferAttribute(read(m.wide ? new Uint32Array(m.t) : new Uint16Array(m.t), m.i, m.t / 3, 3), 1));
    return { who: m.who, mat: m.mat, geometry: g };
  });
  return { gap: meta.gap, him: meta.him, her: meta.her, parts };
}

/** Vertex tint, roughness and baked contact shade, shared by every material on the dancers. */
export function sculpted<T extends THREE.MeshStandardMaterial>(m: T, extra?: (s: THREE.WebGLProgramParametersWithUniforms) => void): T {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 tint; attribute vec4 surf; varying vec3 vTint; varying vec2 vSurf;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvTint = tint.rgb * tint.rgb; vSurf = surf.xy;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vTint; varying vec2 vSurf;")
      .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= vTint * mix(.55, 1., vSurf.y);")
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = roughness * vSurf.x;")
      .replace("#include <aomap_fragment>", "#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= vSurf.y; reflectedLight.indirectSpecular *= vSurf.y * vSurf.y; reflectedLight.directSpecular *= mix(.3, 1., vSurf.y);");
    extra?.(s);
  };
  m.customProgramCacheKey = () => "sculpted" + m.name;
  return m;
}

/** Strand texture: fine streaks along each lock, used for shade and sheen. */
function strands() {
  const w = 512, h = 64, cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const x = cv.getContext("2d")!, im = x.createImageData(w, h);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const base = Array.from({ length: w }, () => 0.35 + 0.65 * rnd());
  for (let i = 0; i < w; i++) {
    const k = (base[i] + base[(i + 1) % w] * 0.6) / 1.6;
    for (let j = 0; j < h; j++) { const v = 255 * Math.min(1, k * (0.9 + 0.1 * Math.sin(j * 0.2 + i))); const o = (j * w + i) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = v; im.data[o + 3] = 255; }
  }
  x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

export function materials(faces: { him: THREE.Texture; her: THREE.Texture }) {
  const st = strands();
  const std = (o: THREE.MeshPhysicalMaterialParameters & { name: string }, x?: Parameters<typeof sculpted>[1]) => sculpted(new THREE.MeshPhysicalMaterial(o), x);
  const hair = (name: string, color: string, sheen: string) => std({ name, color, roughness: 1, specularIntensity: 1, specularColor: new THREE.Color(sheen), side: THREE.DoubleSide, map: st, bumpMap: st, bumpScale: 0.5 });
  for (const t of [faces.him, faces.her]) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; }
  // a little warmth bleeds through skin where the light turns away
  const soft = (s: THREE.WebGLProgramParametersWithUniforms) => { s.fragmentShader = s.fragmentShader.replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\nreflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.085,.03,.02);"); };
  return {
    him: { face: std({ name: "f1", map: faces.him, roughness: 1 }, soft), hair: hair("h1", "#2a1c17", "#e2c3a4") },
    her: { face: std({ name: "f2", map: faces.her, roughness: 1 }, soft), hair: hair("h2", "#1d1618", "#c3c7dc") },
    skin: std({ name: "skin", roughness: 1 }, soft),
    ear: std({ name: "ear", roughness: 1 }, soft),
    cloth: std({ name: "cloth", roughness: 1, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color("#5a5d6c") }),
    gloss: std({ name: "gloss", roughness: 1, clearcoat: 0.5, clearcoatRoughness: 0.25 }),
    velvet: std({ name: "velvet", roughness: 1, sheen: 0.45, sheenRoughness: 0.5, sheenColor: new THREE.Color("#a03045"), side: THREE.DoubleSide }),
    skirt: std({ name: "skirt", color: "#640e1f", roughness: 0.56, sheen: 0.45, sheenRoughness: 0.5, sheenColor: new THREE.Color("#a03045"), side: THREE.DoubleSide }),
    gold: std({ name: "gold", roughness: 1, metalness: 1 }),
  };
}

/** Meshes for both dancers, bound to the waltz. */
export function dress(s: Sculpture, m: ReturnType<typeof materials>, w: { him: { skeleton: THREE.Skeleton }; her: { skeleton: THREE.Skeleton }; skirt: { geometry: THREE.BufferGeometry } }) {
  const g = new THREE.Group();
  for (const p of s.parts) {
    const own = m[p.who] as Record<string, THREE.Material>, mat = own[p.mat] ?? (m as unknown as Record<string, THREE.Material>)[p.mat];
    const mesh = new THREE.SkinnedMesh(p.geometry, mat); mesh.bindMode = "detached"; mesh.bind(w[p.who].skeleton, new THREE.Matrix4());
    mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; g.add(mesh);
  }
  const skirt = new THREE.Mesh(w.skirt.geometry, m.skirt); skirt.frustumCulled = false; skirt.castShadow = skirt.receiveShadow = true; g.add(skirt);
  return g;
}

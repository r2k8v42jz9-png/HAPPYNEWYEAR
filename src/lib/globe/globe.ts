import * as THREE from "three";
import { dress, materials, unpack, type Sculpture } from "./couple";
import { LOOP, Waltz } from "./waltz";
import { glass, glowTexture, MID, plinth, studio, winter } from "./world";

export type Assets = { sculpture: Sculpture; him: ImageBitmap | HTMLImageElement; her: ImageBitmap | HTMLImageElement };
export type Frame = { cx: number; cy: number; unit: number };

let assets: Promise<Assets> | null = null;
const picture = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
/** Safe to call early: the scene before this one uses it so the globe is ready on arrival. */
export function preload(): Promise<Assets> {
  assets ??= Promise.all([
    fetch("/models/couple.bin.gz").then((r) => { if (!r.ok) throw new Error("model " + r.status); return r.arrayBuffer(); }),
    picture("/models/him-face.webp"), picture("/models/her-face.webp"),
  ]).then(([b, him, her]) => ({ sculpture: unpack(b), him, her })).catch((e) => { assets = null; throw e; });
  return assets;
}

const DIST = 9;

export class Globe {
  private r: THREE.WebGLRenderer; private inside = new THREE.Scene(); private outside = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(20, 1, 4, 16);
  private rt: THREE.WebGLRenderTarget; private waltz: Waltz; private time = { value: 0 }; private scale = { value: 1 }; private size = { value: new THREE.Vector2() }; private view: { value: THREE.Texture | null } = { value: null };
  private snow: { value: number }; private ball: ReturnType<typeof glass>; private shade: THREE.Mesh; private w = 1; private h = 1; private dpr = 2;
  wish = 0; yaw = 0; private junk: THREE.Texture[] = [];

  constructor(canvas: HTMLCanvasElement, a: Assets) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "default" }));
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.setClearColor(0, 0);
    const env = studio(r); this.junk.push(env);
    this.inside.environment = env; this.inside.environmentIntensity = 0.36; this.outside.environment = env; this.outside.environmentIntensity = 1;

    const world = winter(this.time, this.scale); this.snow = world.amount; this.inside.add(world.group);
    const face = (i: CanvasImageSource & { width: number }) => { const t = new THREE.Texture(i as HTMLImageElement); t.needsUpdate = true; this.junk.push(t); return t; };
    this.waltz = new Waltz(a.sculpture.him, a.sculpture.her, a.sculpture.gap);
    this.inside.add(dress(a.sculpture, materials({ him: face(a.him), her: face(a.her) }), this.waltz));

    const key = new THREE.DirectionalLight("#ffd2a0", 3.3); key.position.set(-2.4, 3.3, 3.2); key.target.position.set(0, 0.9, 0); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -1.35, right: 1.35, top: 1.45, bottom: -1.35, near: 2.5, far: 8 }); key.shadow.camera.updateProjectionMatrix(); key.shadow.bias = -0.0012; key.shadow.normalBias = 0.012; key.shadow.radius = 3;
    const moon = new THREE.DirectionalLight("#8eacff", 3.4); moon.position.set(2.4, 1.15, -2.6);
    const fill = new THREE.DirectionalLight("#ffb28a", 0.55); fill.position.set(2.5, 0.6, 3);
    this.inside.add(key, key.target, moon, fill, new THREE.HemisphereLight("#6f82c4", "#b8a0a0", 0.5));

    this.shade = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.75).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTexture(128, 1.1), color: "#1b1430", transparent: true, opacity: 0.72, depthWrite: false })); this.shade.renderOrder = 1; this.inside.add(this.shade);

    this.ball = glass(this.view, this.size); const lamp = new THREE.DirectionalLight("#ffd8ae", 2); lamp.position.set(-3, 4, 4);
    this.outside.add(plinth(), this.ball, lamp);
    // the pool of shade and warm spill it stands in
    const spill = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.5), new THREE.MeshBasicMaterial({ map: glowTexture(128, 1.6), color: "#000", transparent: true, opacity: 0.85, depthWrite: false })); spill.position.set(0, -0.62, -0.4); spill.renderOrder = -1; this.outside.add(spill);
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); this.view.value = this.rt.texture;
  }

  resize(w: number, h: number, dpr: number) {
    this.w = w; this.h = h; this.dpr = dpr; this.r.setPixelRatio(dpr); this.r.setSize(w, h, false);
    this.rt.setSize(Math.round(w * dpr), Math.round(h * dpr)); this.r.getDrawingBufferSize(this.size.value);
  }

  /** Places the globe: (cx, cy) is the middle of the glass in CSS pixels, `unit` how many pixels one metre takes. */
  private frame(f: Frame) {
    const c = this.cam, focal = f.unit * DIST, a = this.yaw, tilt = 0.075;
    c.fov = (2 * Math.atan(this.h / 2 / focal) * 180) / Math.PI; c.aspect = this.w / this.h;
    c.setViewOffset(this.w, this.h, this.w / 2 - f.cx, this.h / 2 - f.cy, this.w, this.h);
    c.position.set(Math.sin(a) * Math.cos(tilt) * DIST, MID + Math.sin(tilt) * DIST, Math.cos(a) * Math.cos(tilt) * DIST); c.lookAt(0, MID, 0);
    this.scale.value = focal * this.dpr; (this.ball.material.uniforms.bend.value as THREE.Vector2).set((f.unit * 1.55) / this.w, (f.unit * 1.55) / this.h);
  }

  draw(seconds: number, f: Frame) {
    const t = ((seconds % LOOP) + LOOP) % LOOP; this.time.value = t / LOOP; this.snow.value = 0.46 + 0.4 * this.wish;
    this.frame(f); this.waltz.update(t); this.shade.matrixAutoUpdate = false; this.shade.matrix.copy(this.waltz.root); this.shade.matrix.elements[13] = 0.014;
    const r = this.r; r.setRenderTarget(this.rt); r.clear(); r.render(this.inside, this.cam);
    r.setRenderTarget(null); r.render(this.outside, this.cam);
  }

  /** Compiles every shader without blocking the page, so the first frame does not stutter. */
  async warm(f: Frame) { this.frame(f); this.waltz.update(0); this.r.setRenderTarget(this.rt); await this.r.compileAsync(this.inside, this.cam); this.r.setRenderTarget(null); await this.r.compileAsync(this.outside, this.cam); }

  dispose() {
    for (const s of [this.inside, this.outside]) s.traverse((o) => {
      const m = o as THREE.Mesh; if (m.geometry && !(o as THREE.SkinnedMesh).isSkinnedMesh) m.geometry.dispose();
      for (const k of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) { for (const v of Object.values(k)) if (v instanceof THREE.Texture) v.dispose(); k.dispose(); }
      if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose(); if ((o as THREE.DirectionalLight).isDirectionalLight) (o as THREE.DirectionalLight).dispose();
    });
    this.junk.forEach((t) => t.dispose()); this.rt.dispose(); this.r.dispose(); this.r.forceContextLoss();
  }
}
export { LOOP };

"use client";
import { useEffect, useRef } from "react";

/**
 * One canvas for the whole journey, so petals keep drifting through every transition.
 * Petals are pre-rendered 3D sprites: 24 frames of a full tumble, for three petal shapes.
 */
const FRAMES = 24;
const CELL = 112;
type Petal = { x: number; y: number; z: number; kind: number; phase: number; spin: number; sway: number; rot: number; vr: number; born: number };
type Dust = { x: number; y: number; r: number; s: number; p: number };

export function Atmosphere({ petals, dust, gust, still, behind }: { petals: number; dust: number; gust: number; still: boolean; behind?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const target = useRef({ petals, dust });
  const wind = useRef(0);
  const wake = useRef<() => void>(() => {});

  useEffect(() => { target.current = { petals, dust }; wake.current(); }, [petals, dust]);
  useEffect(() => { if (gust) wind.current = 1; }, [gust]);

  useEffect(() => {
    if (still) return;
    const cv = ref.current!;
    const ctx = cv.getContext("2d")!;
    const sprite = new Image();
    sprite.src = "/images/scene/petals.webp";
    let w = 0, h = 0, raf = 0, last = 0;
    const P: Petal[] = [];
    const D: Dust[] = [];

    const size = () => {
      const d = Math.min(devicePixelRatio || 1, 2);
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w * d; cv.height = h * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    const petal = (now: number, anywhere: boolean): Petal => ({
      x: Math.random() * w * 1.2 - w * 0.1,
      y: anywhere ? -h * 0.7 * Math.random() - 60 : -80 - Math.random() * 220,
      z: 0.45 + Math.random() ** 2 * 1.05,
      kind: Math.floor(Math.random() * 3),
      phase: Math.random(), spin: (0.07 + Math.random() * 0.1) * (Math.random() < 0.5 ? -1 : 1),
      sway: Math.random() * 6.28, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3, born: now,
    });

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      // 40fps is indistinguishable at this pace and far kinder to a phone battery
      if (now - last < 24) return;
      const dt = Math.min((now - last) / 1000, 0.06); last = now;
      wind.current *= Math.exp(-dt * 0.9);
      const g = wind.current;
      ctx.clearRect(0, 0, w, h);

      const want = target.current;
      while (D.length < want.dust) D.push({ x: Math.random() * w, y: Math.random() * h, r: 0.4 + Math.random() * 0.9, s: 3 + Math.random() * 8, p: Math.random() * 6.28 });
      if (D.length > want.dust) D.length = want.dust;
      ctx.fillStyle = "#c9a66b";
      for (const d of D) {
        d.y -= d.s * dt; d.x += Math.sin(now / 2600 + d.p) * 5 * dt + g * 60 * dt;
        if (d.y < -4) { d.y = h + 4; d.x = Math.random() * w; }
        ctx.globalAlpha = 0.16 + 0.3 * (0.5 + 0.5 * Math.sin(now / 1500 + d.p));
        ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 6.29); ctx.fill();
      }

      const count = Math.round(want.petals * Math.min(1.7, Math.max(1, w / 620)));
      if (P.length < count) P.push(petal(now, P.length < count - 2));
      if (sprite.complete && sprite.naturalWidth) {
        for (let i = P.length - 1; i >= 0; i--) {
          const p = P[i];
          p.sway += dt * 0.8; p.phase += p.spin * dt * (1 + g * 4); p.rot += p.vr * dt * (1 + g * 3);
          p.y += (24 + 24 * p.z) * dt * (1 + 0.25 * Math.sin(p.sway * 2)) - g * 70 * dt;
          p.x += (Math.sin(p.sway) * 17 + 5 + g * 330 * p.z) * dt;
          if (p.y > h + 90 || p.x > w + 140) { if (P.length > count) P.splice(i, 1); else P[i] = petal(now, false); continue; }
          const f = ((Math.floor(p.phase * FRAMES) % FRAMES) + FRAMES) % FRAMES;
          const s = 62 * p.z;
          ctx.globalAlpha = Math.min(1, 0.35 + p.z * 0.55) * Math.min(1, (h + 90 - p.y) / 160);
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.drawImage(sprite, f * CELL, p.kind * CELL, CELL, CELL, -s / 2, -s / 2, s, s);
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
      if (!want.petals && !want.dust && !P.length) { cancelAnimationFrame(raf); raf = 0; }
    };
    const start = () => { if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    const vis = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else start(); };
    wake.current = start;
    size(); start();
    const ro = new ResizeObserver(size); ro.observe(cv);
    document.addEventListener("visibilitychange", vis);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener("visibilitychange", vis); wake.current = () => {}; };
  }, [still]);

  return <canvas ref={ref} aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full ${behind ? "z-0" : "z-20"}`} />;
}

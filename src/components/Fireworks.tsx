"use client";
import { useEffect, useRef } from "react";

/**
 * Distant fireworks over still water. Additive light on one canvas; the lower
 * part is the same picture, flipped, dimmed and broken up by ripples.
 */
type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; c: number; w: number };
type Shell = { x: number; y: number; ty: number; v: number; size: number; c: number; slow: boolean };
const COLORS = ["255,214,150", "232,196,138", "232,220,203", "190,88,92"];
const HORIZON = 0.8;

export function Fireworks({ level, still }: { level: 0 | 1 | 2 | 3; still: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const lv = useRef(level);
  useEffect(() => { lv.current = level; }, [level]);

  useEffect(() => {
    const cv = ref.current!, ctx = cv.getContext("2d")!;
    let w = 0, h = 0, d = 1, hz = 0, raf = 0, last = 0, wait = 0.3, seenLevel = 0;
    let stars: [number, number, number, number][] = [];
    const sparks: Spark[] = [], shells: Shell[] = [], glows: { x: number; y: number; r: number; t: number; c: number }[] = [];
    const land = document.createElement("canvas");

    const size = () => {
      d = Math.min(devicePixelRatio || 1, 1.75); w = cv.clientWidth; h = cv.clientHeight; hz = Math.round(h * HORIZON);
      cv.width = Math.round(w * d); cv.height = Math.round(h * d);
      stars = Array.from({ length: Math.min(130, Math.round((w * h) / 3600)) }, () => [Math.random() * w, Math.random() ** 1.3 * hz * 0.94, 0.3 + Math.random() * 0.75, Math.random() * 6.28]);
      // far shoreline with a scatter of lit windows
      land.width = cv.width; land.height = Math.round(40 * d);
      const g = land.getContext("2d")!; g.scale(d, d); g.fillStyle = "#060405"; g.beginPath(); g.moveTo(0, 40);
      for (let x = 0; x <= w + 6; x += 5) g.lineTo(x, 29 - 9 * Math.sin(x / 97 + 1) - 5 * Math.sin(x / 41) - 1.6 * Math.sin(x / 5.3) - Math.random() * 1.6);
      g.lineTo(w, 40); g.fill();
      for (let i = 0; i < w / 17; i++) { g.fillStyle = `rgba(226,176,106,${0.25 + Math.random() * 0.5})`; g.fillRect(Math.random() * w, 35.5 + Math.random() * 3, 1.1, 1.1); }
      if (still) draw(0);
    };

    const burst = (s: Shell) => {
      const n = Math.round((s.slow ? 105 : 125) * Math.min(1, 0.7 + w / 2400));
      glows.push({ x: s.x, y: s.y, r: s.size * 1.25, t: 0, c: s.c });
      for (let i = 0; i < n; i++) {
        // points on a sphere, seen flat: gives real depth instead of a ring
        const u = Math.random() * 2 - 1, a = Math.random() * 6.283, q = Math.sqrt(1 - u * u), sp = s.size * (0.86 + Math.random() * 0.22) * 1.5;
        sparks.push({ x: s.x, y: s.y, vx: q * Math.cos(a) * sp, vy: (s.slow ? -0.12 * sp : 0) + q * Math.sin(a) * sp, life: 0, max: (s.slow ? 2.7 : 1.9) * (0.7 + Math.random() * 0.45), c: Math.random() < 0.82 ? s.c : 2, w: 0.7 + Math.random() * 0.6 });
      }
    };
    const launch = (big: boolean) => {
      const side = Math.random() < 0.5 ? 0.06 + Math.random() * 0.3 : 0.64 + Math.random() * 0.3;
      shells.push({ x: w * (big ? 0.2 + Math.random() * 0.6 : side), y: hz, ty: hz * (0.1 + Math.random() * 0.42), v: hz * 0.75, size: Math.min(w, h) * (big ? 0.4 + Math.random() * 0.1 : 0.2 + Math.random() * 0.12), c: Math.random() < 0.72 ? (Math.random() < 0.6 ? 0 : 1) : 3, slow: Math.random() < 0.5 });
    };

    function draw(now: number) {
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      for (const [x, y, r, p] of stars) { ctx.globalAlpha = 0.28 + 0.34 * Math.sin(now / 1900 + p) ** 2; ctx.fillStyle = "#efe2cd"; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill(); }
      ctx.globalAlpha = 1;
      for (const g of glows) {
        const k = g.t < 0.25 ? g.t / 0.25 : Math.max(0, 1 - (g.t - 0.25) / 1.9), R = g.r * (1 + g.t * 0.3);
        const gr = ctx.createRadialGradient(g.x, g.y, 0, g.x, g.y, R);
        gr.addColorStop(0, `rgba(${COLORS[g.c]},${0.2 * k})`); gr.addColorStop(0.4, `rgba(150,56,44,${0.08 * k})`); gr.addColorStop(1, "rgba(50,16,22,0)");
        ctx.fillStyle = gr; ctx.fillRect(g.x - R, g.y - R, R * 2, R * 2);
      }
      ctx.lineCap = "round";
      for (const s of shells) { ctx.strokeStyle = "rgba(232,196,138,.5)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x, s.y + 12); ctx.stroke(); }
      for (const s of sparks) {
        const k = s.life / s.max, a = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4, tw = k > 0.55 ? 0.55 + 0.45 * Math.sin(now / 45 + s.max * 900) : 1;
        ctx.strokeStyle = `rgba(${COLORS[s.c]},${0.88 * a * tw})`; ctx.lineWidth = s.w * (1.25 - k * 0.6);
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 0.12, s.y - s.vy * 0.12 - 0.4); ctx.stroke();
      }
      ctx.globalCompositeOperation = "source-over";
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const H = Math.round(hz * d);
      ctx.clearRect(0, H, cv.width, cv.height - H);
      ctx.drawImage(land, 0, H - land.height);
      const N = 30, depth = cv.height - H;
      for (let i = 0; i < N; i++) {
        const k = i / N, y0 = H + depth * k, sh = depth / N + 1, sy = H - (depth * k + sh) * 2.1;
        if (sy < 0) continue;
        ctx.globalAlpha = 0.5 * (1 - k) ** 1.1;
        const off = Math.sin(now / 620 + i * 1.7) * (1 + k * 9) * d;
        ctx.save(); ctx.translate(off, y0 + sh); ctx.scale(1, -1); ctx.drawImage(cv, 0, sy, cv.width, sh * 2.1, 0, 0, cv.width, sh); ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - last < 24) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const L = lv.current;
      if (L !== seenLevel) { seenLevel = L; if (L === 3) { wait = 1.1; launch(true); } }
      wait -= dt;
      if (L && wait <= 0) { launch(L === 3 && Math.random() < 0.45); wait = L === 3 ? 0.5 + Math.random() * 0.55 : L === 2 ? 1.7 + Math.random() * 1.7 : 3.4 + Math.random() * 1.6; }
      for (let i = shells.length - 1; i >= 0; i--) { const s = shells[i]; s.y -= s.v * dt * (0.25 + 0.75 * Math.min(1, (s.y - s.ty) / (hz * 0.3))); if (s.y - s.ty < 3) { shells.splice(i, 1); burst(s); } }
      for (let i = glows.length - 1; i >= 0; i--) { glows[i].t += dt; if (glows[i].t > 2.2) glows.splice(i, 1); }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]; s.life += dt; if (s.life > s.max) { sparks.splice(i, 1); continue; }
        const f = Math.exp(-dt * 1.55); s.vx *= f; s.vy = s.vy * f + 26 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      }
      draw(now);
    };
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden && !still) { last = performance.now(); raf = requestAnimationFrame(frame); } };
    size(); vis();
    const ro = new ResizeObserver(size); ro.observe(cv);
    document.addEventListener("visibilitychange", vis);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener("visibilitychange", vis); };
  }, [still]);

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />;
}

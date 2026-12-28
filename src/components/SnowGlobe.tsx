"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { content } from "@/data/content";
import type { Globe } from "@/lib/globe/globe";
import { useBeats } from "@/lib/useBeats";
import { Continue, Copy, Reveal, type SceneProps } from "./ui";

/* after the wish: 1 stars circle · 2 heart · 3 promise · 4 greeting · 5 continue */
const WISH = [60, 5600, 2400, 5600, 3000] as const, NONE = [] as const;
/** World measurements shared with the 3D scene, in metres: middle of the glass and its height above the snow. */
const MID = 0.93, TAU = Math.PI * 2;
const ease = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const heart = (t: number): [number, number] => [0.115 * 16 * Math.sin(t) ** 3, 1.62 + 0.118 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))];
/** Where each of the eight stars sits on the heart, left to right as they hang around the globe. */
const PLACES = [Math.PI, TAU - 2.05, TAU - 1.3, TAU - 0.62, 0, 0.62, 1.3, 2.05];
const OUTLINE = "M" + Array.from({ length: 97 }, (_, i) => heart((i / 96) * TAU).map((v, k) => (k ? -v : v).toFixed(3)).join(" ")).join("L");

export function SnowGlobe({ next, revisited }: SceneProps) {
  const t = content.globe;
  const still = useReducedMotion() ?? false;
  const [open, setOpen] = useState<number | null>(null);
  const [read, setRead] = useState<number[]>([]);
  const [wished, setWished] = useState(false);
  const [close, setClose] = useState(false);
  const [mode, setMode] = useState<"loading" | "live" | "film">("loading");
  const { beat, skip } = useBeats(wished ? WISH : NONE, revisited || still ? 0.55 : 1);

  const box = useRef<HTMLDivElement>(null), host = useRef<HTMLDivElement>(null), film = useRef<HTMLDivElement>(null), line = useRef<SVGSVGElement>(null);
  const stars = useRef<(HTMLButtonElement | null)[]>([]);
  const state = useRef({ beat: 0, wished: false, close: false, mode: "loading" as typeof mode, still: false });
  useEffect(() => { state.current = { beat, wished, close: close && !wished, mode, still }; }, [beat, wished, close, mode, still]);

  // The 3D world. Anything that goes wrong falls back to a film of the same scene.
  const globe = useRef<Globe | null>(null);
  useEffect(() => {
    if (still) return;
    let gone = false, g: Globe | null = null;
    const cv = document.createElement("canvas"); cv.className = "globe-canvas"; cv.style.opacity = "0"; cv.setAttribute("aria-hidden", "true");
    const fail = () => { if (gone) return; globe.current = null; cv.remove(); setMode("film"); };
    host.current!.append(cv); cv.addEventListener("webglcontextlost", fail);
    (async () => {
      const lib = await import("@/lib/globe/globe"), a = await lib.preload();
      if (gone) return;
      g = new lib.Globe(cv, a);
      const r = box.current!.getBoundingClientRect(); g.resize(r.width, r.height, Math.min(devicePixelRatio || 1, 2));
      await g.warm({ cx: r.width / 2, cy: r.height / 2, unit: r.width / 3.6 });
      if (gone) return;
      globe.current = g; setMode("live"); requestAnimationFrame(() => { cv.style.opacity = "1"; });
    })().catch(fail);
    return () => { gone = true; cv.removeEventListener("webglcontextlost", fail); globe.current = null; g?.dispose(); cv.remove(); };
  }, [still]);

  // One clock for the globe, its stars and the heart.
  useEffect(() => {
    const el = box.current!; let w = 1, h = 1, raf = 0, last = 0, clock = 1.2, wish = 0, orbit = 0, form = 0, near = 0, met = false, dpr = Math.min(devicePixelRatio || 1, 2), slow = 0, counted = 0, yaw = 0, pull = 0;
    const size = () => { w = el.clientWidth || 1; h = el.clientHeight || 1; globe.current?.resize(w, h, dpr); if (state.current.still) paint(0); };
    const drag = { id: -1, x: 0, from: 0, moved: 0 };
    const down = (e: PointerEvent) => { if ((e.target as Element).closest(".globe-star")) return; drag.id = e.pointerId; drag.x = e.clientX; drag.from = pull; drag.moved = 0; };
    const move = (e: PointerEvent) => { if (e.pointerId !== drag.id) return; const d = e.clientX - drag.x; drag.moved = Math.max(drag.moved, Math.abs(d)); if (drag.moved > 6) pull = Math.max(-0.75, Math.min(0.75, drag.from - d * 0.005)); };
    const up = (e: PointerEvent) => { if (e.pointerId === drag.id) drag.id = -1; };

    const paint = (dt: number) => {
      const s = state.current, live = s.mode === "live" ? globe.current : null;
      const toward = (v: number, to: number, rate: number) => (s.still ? to : v + (to - v) * (1 - Math.exp(-dt * rate)));
      wish = toward(wish, s.wished ? 1 : 0, 0.9); near = toward(near, s.close ? 1 : 0, 2.2); yaw = toward(yaw, pull, 7); if (drag.id < 0) pull = toward(pull, 0, 0.35);
      if (live && !met) { met = true; clock = 1.2; } // the picture was taken at this very moment of the dance
      form = s.beat >= 2 ? Math.min(1, form + (s.still ? 1 : dt / 2.4)) : 0; if (s.wished && !s.still) orbit += dt * ease(wish * 1.6) * (1 - ease(form)) * 1.25;

      // framing: the whole globe, close to the two of them, or stepped back for the heart
      const fit = Math.min(w / 3.62, h / 3.82, 250), back = Math.min(w / 4.3, h / 4.0, 230), into = Math.max(fit * 1.25, Math.min(h / 2.3, 420));
      const n = ease(near), unit = (fit + (into - fit) * n) * (1 - ease(wish)) + back * ease(wish);
      const aim = 1.03 + (1.06 - 1.03) * n + 0.10 * ease(wish) * (1 - n), cx = w / 2, cy = h / 2 + (aim - MID) * unit;
      if (live) { live.wish = wish; live.yaw = yaw; live.draw(clock, { cx, cy, unit }); }
      if (film.current) film.current.style.transform = `translate(${cx}px, ${cy}px) scale(${unit / 100})`;
      if (line.current) { line.current.style.transform = `translate(${cx}px, ${cy + MID * unit}px) scale(${unit})`; }

      const wide = Math.max(1.5, Math.min(1.98, w / 2 / fit - 0.22));
      stars.current.forEach((b, i) => {
        if (!b) return;
        const a = (192 - i * 29.15) * (Math.PI / 180), bob = s.still ? 0 : 0.028 * Math.sin(clock * 0.9 + i * 1.7);
        let x = Math.cos(a) * wide, y = MID + Math.sin(a) * 1.78 + bob, z = 1;
        const o = ease(wish * 1.5), q = Math.PI + (i * TAU) / 8 + orbit; // a tilted ring around the glass
        const rx = Math.cos(q) * 1.92, rz = Math.sin(q), ry = MID + 0.08 + rz * -0.42 + 0.22 * Math.cos(q);
        if (o > 0 && !s.still) { x += (rx - x) * o; y += (ry - y) * o; z = o > 0.5 ? rz : 1; }
        const [hx, hy] = heart(PLACES[i]), f = ease(form * 1.5 - i * 0.05); x += (hx - x) * f; y += (hy - y) * f; if (f > 0.3) z = 1;
        const tw = 1 + (s.still ? 0 : 0.07 * Math.sin(clock * 2.1 + i * 2.3)), k = tw * (1 + 0.18 * o * z * (1 - f) + 0.12 * f) * (1 - 0.12 * n);
        b.style.transform = `translate(${cx + x * unit}px, ${cy - (y - MID) * unit}px) scale(${k})`; b.style.zIndex = z < 0 ? "0" : "3";
      });
    };
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - last < 14) return; // 60 a second is plenty, even on a 120 Hz screen
      const raw = (now - last) / 1000, dt = Math.min(raw, 0.05); last = now; clock += dt; paint(dt);
      // If the phone struggles, draw fewer pixels; if it still struggles, play the film instead.
      if (state.current.mode === "live" && raw < 0.5) {
        slow += raw; counted++;
        if (slow > 2.5) { const ms = (slow / counted) * 1000; slow = counted = 0; if (ms > 26 && dpr > 1) { dpr = Math.max(1, dpr - 0.5); size(); } else if (ms > 60) setMode("film"); }
      }
    };
    const run = () => { cancelAnimationFrame(raf); raf = 0; if (!document.hidden && !state.current.still) { last = performance.now(); slow = counted = 0; raf = requestAnimationFrame(frame); } };
    const redraw = () => paint(0); window.addEventListener("globe-still", redraw);
    size(); paint(0); run();
    const ro = new ResizeObserver(size); ro.observe(el);
    el.addEventListener("pointerdown", down); window.addEventListener("pointermove", move); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up); document.addEventListener("visibilitychange", run);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener("globe-still", redraw); el.removeEventListener("pointerdown", down); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); document.removeEventListener("visibilitychange", run); };
  }, [still]);
  // Without motion there is no clock, so redraw when something changes.
  useEffect(() => { if (still) window.dispatchEvent(new Event("globe-still")); }, [still, beat, wished, close]);

  const touch = (i: number) => { setOpen((o) => (o === i ? null : i)); setRead((r) => (r.includes(i) ? r : [...r, i])); };
  const press = useRef({ x: 0, y: 0 });

  return (
    <div className="scene flex flex-col items-center text-center" onClick={wished ? skip : undefined}>
      <Reveal delay={0.7} className="pt-[.5svh]"><h1 className="display !text-[clamp(1.6rem,6.6vw,2.7rem)]"><Copy>{t.title}</Copy></h1></Reveal>

      <div ref={box} className="relative -mx-6 min-h-0 w-[100vw] flex-1 select-none [overflow-x:clip]" role="group" aria-label="A glass snow globe on a burgundy and gold base. Inside, the two of you waltz slowly under falling snow: him in a black suit, her in a long burgundy dress.">
        {/* painted at once, then the living scene dissolves over it */}
        <div className={`pointer-events-none absolute inset-0 z-[1] overflow-clip transition-opacity delay-[1700ms] duration-300 ${mode === "live" && !still ? "opacity-0" : ""}`} aria-hidden="true">
          <div ref={film} className="absolute left-0 top-0 h-0 w-0"><Film moving={mode === "film" && !still} /></div>
        </div>
        <div ref={host} className="absolute inset-0 z-[1]" />
        {!wished && <button type="button" tabIndex={-1} aria-hidden="true" className="absolute left-1/2 top-1/2 z-[2] aspect-square h-[72%] max-w-[78%] -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full active:cursor-grabbing"
          onPointerDown={(e) => { press.current = { x: e.clientX, y: e.clientY }; }} onClick={(e) => { if (Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) < 8) setClose((c) => !c); }} />}
        <svg ref={line} aria-hidden="true" className="pointer-events-none absolute left-0 top-0 z-[2] h-px w-px origin-top-left overflow-visible" fill="none" strokeLinecap="round">
          {beat >= 2 && [["#ffcf86", 0.05, 0.16], ["#ffe2b0", 0.0085, 0.95]].map(([c, width, o]) => (
            <motion.path key={c} d={OUTLINE} stroke={c as string} strokeWidth={width as number} initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: o as number }} transition={{ duration: still ? 0.01 : 2.6, delay: still ? 0 : 1.5, ease: [0.4, 0, 0.3, 1] }} />
          ))}
        </svg>
        {t.stars.slice(0, 8).map((m, i) => (
          <button key={i} ref={(e) => { stars.current[i] = e; }} type="button" className="globe-star" aria-label={`Star ${i + 1} of 8`} aria-pressed={!wished && open === i} data-read={read.includes(i) && !wished} data-wish={wished} disabled={wished} onClick={() => touch(i)}><Star /></button>
        ))}
      </div>

      <div className="flex min-h-[5.6rem] w-full max-w-xl items-center justify-center [@media(max-height:700px)]:min-h-[4.6rem]" aria-live="polite">
        <AnimatePresence mode="wait">
          {!wished && open === null && <Reveal key="hint" delay={read.length ? 0 : 1.4} duration={1} className="support text-balance"><Copy>{t.hint}</Copy></Reveal>}
          {!wished && open !== null && <Reveal key={open} duration={0.9} className="display italic !text-[clamp(1.35rem,5.6vw,2.1rem)]"><Copy>{t.stars[open]}</Copy></Reveal>}
          {beat === 3 && <Reveal key="promise" duration={2} className="display !text-[clamp(1.4rem,5.9vw,2.4rem)]"><Copy>{t.promise}</Copy></Reveal>}
          {beat >= 4 && <Reveal key="greeting" duration={2.2} className="display !text-[clamp(1.75rem,7.4vw,3.2rem)] text-[#ecd6ab]"><Copy>{t.greeting}</Copy></Reveal>}
        </AnimatePresence>
      </div>
      <div className="flex min-h-[3.8rem] items-center justify-center">
        {!wished && <motion.button type="button" className="cta" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.4, delay: revisited ? 0.8 : 2.6 }} onClick={(e) => { e.stopPropagation(); setOpen(null); setWished(true); }}><span><Copy>{t.wish}</Copy></span></motion.button>}
        {beat >= 5 && <Continue label={t.next} onClick={next} />}
      </div>
    </div>
  );
}

/** Pre-rendered from the same 3D scene. One picture unit is a hundredth of a metre, so it scales exactly like the live globe. */
function Film({ moving }: { moving: boolean }) {
  const at = "absolute -left-[195px] -top-[195px] h-[390px] w-[390px] max-w-none";
  const mask = "url(/images/scene/globe-still.webp) center / 100% 100%";
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/scene/globe-still.webp" alt="" className={at} />
      {moving && <video ref={(v) => { if (v) { v.muted = true; v.play().catch(() => {}); } }} src="/videos/globe-waltz.mp4" className={at} style={{ mask, WebkitMask: mask }} muted loop playsInline disablePictureInPicture tabIndex={-1} />}
    </>
  );
}

function Star() {
  const p = Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5, r = i % 2 ? 4.7 : 11.5; return [12 + Math.sin(a) * r, 12 - Math.cos(a) * r]; });
  const tone = ["#fff1cf", "#d99f4b", "#ffd98f", "#b9782f", "#f3c06a", "#a5662a", "#ffdf9f", "#c98c3d", "#fff4d8", "#e8b45f"];
  return <svg viewBox="0 0 24 24" aria-hidden="true">{p.map((a, i) => { const b = p[(i + 1) % 10]; return <path key={i} d={`M12 12L${a[0].toFixed(2)} ${a[1].toFixed(2)}L${b[0].toFixed(2)} ${b[1].toFixed(2)}Z`} fill={tone[i]} stroke={tone[i]} strokeWidth=".25" strokeLinejoin="round" />; })}</svg>;
}

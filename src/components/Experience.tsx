"use client";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState, type ComponentType } from "react";
import { content } from "@/data/content";
import { Atmosphere } from "./Atmosphere";
import { BloomingRose } from "./BloomingRose";
import { Envelope } from "./Envelope";
import { FinalMessage } from "./FinalMessage";
import { LoveLetter } from "./LoveLetter";
import { MemoryGallery } from "./MemoryGallery";
import { NewYearScene } from "./NewYearScene";
import { OpeningScene } from "./OpeningScene";
import { Progress } from "./Progress";
import { SnowGlobe } from "./SnowGlobe";
import type { SceneProps } from "./ui";

type Scene = {
  name: string;
  View: ComponentType<SceneProps>;
  petals: number;
  dust: number;
  /** Where the room's light falls: x%, y%, strength */
  light: [string, string, number];
  /** Scenes that must be opened by hand ignore swipes forward; scrollable ones ignore swipes altogether. */
  gate?: "touch" | "scroll";
};

const SCENES: Scene[] = [
  { name: "Opening", View: OpeningScene, petals: 9, dust: 0, light: ["0%", "14%", 0.75], gate: "touch" },
  { name: "The envelope", View: Envelope, petals: 5, dust: 0, light: ["0%", "0%", 1], gate: "touch" },
  { name: "The letter", View: LoveLetter, petals: 2, dust: 0, light: ["-10%", "-12%", 0.9], gate: "scroll" },
  { name: "The rose", View: BloomingRose, petals: 4, dust: 14, light: ["-14%", "-4%", 0.55] },
  { name: "Our memories", View: MemoryGallery, petals: 2, dust: 0, light: ["10%", "-10%", 0.95] },
  { name: "Our little universe", View: SnowGlobe, petals: 0, dust: 10, light: ["0%", "2%", 0.9] },
  { name: "Midnight", View: NewYearScene, petals: 0, dust: 16, light: ["0%", "40%", 0.6] },
  { name: "The end", View: FinalMessage, petals: 5, dust: 8, light: ["0%", "-34%", 0.7] },
];

const fromHash = () => {
  const n = parseInt(window.location.hash.slice(1), 10);
  return n >= 1 && n <= SCENES.length ? n - 1 : 0;
};

export function Experience() {
  const [scene, setScene] = useState(0);
  const [reached, setReached] = useState(0);
  const [gust, setGust] = useState(0);
  const [marks, showMarks] = useState(true);
  const seen = useRef(new Set<number>());
  const stage = useRef<HTMLElement>(null);
  const still = useReducedMotion() ?? false;
  const current = SCENES[scene];

  const show = useCallback((n: number) => {
    setScene((from) => {
      if (from !== n) seen.current.add(from);
      return n;
    });
    setReached((r) => Math.max(r, n));
    setGust((g) => g + 1);
  }, []);

  /** Each scene is a history entry, so the phone's own back gesture walks back through the story. */
  const go = useCallback((n: number) => {
    if (n < 0 || n >= SCENES.length) return;
    window.history.pushState(null, "", `#${n + 1}`);
    show(n);
  }, [show]);

  useEffect(() => {
    const sync = () => show(fromHash());
    if (fromHash()) sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [show]);

  const next = useCallback(() => go(scene + 1), [go, scene]);

  // Move focus with the story, so keyboards and screen readers follow along.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    stage.current?.querySelector<HTMLElement>(`[data-scene="${scene}"]`)?.focus({ preventScroll: true });
  }, [scene]);

  // Fetch the snow globe while the photographs are being looked at, so it is there on arrival.
  useEffect(() => { if (SCENES[scene + 1]?.View === SnowGlobe && !still) import("@/lib/globe/globe").then((m) => m.preload()).catch(() => {}); }, [scene, still]);

  // Swipe, wheel and arrow keys
  useEffect(() => {
    const el = stage.current!;
    let sx = 0, sy = 0, id = -1, locked = performance.now() + 1100;
    const gate = SCENES[scene].gate;
    const move = (dir: 1 | -1) => {
      if (performance.now() < locked || document.querySelector("dialog[open]")) return;
      if (dir === 1 && gate) return;
      if (scene + dir < 0 || scene + dir >= SCENES.length) return;
      locked = performance.now() + 1100;
      go(scene + dir);
    };
    const down = (e: PointerEvent) => { sx = e.clientX; sy = e.clientY; id = (e.target as Element).closest("input,[data-noswipe]") ? -1 : e.pointerId; };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id || gate === "scroll") return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dy) > 70 && Math.abs(dy) > Math.abs(dx) * 1.6) move(dy < 0 ? 1 : -1);
    };
    const wheel = (e: WheelEvent) => { if (gate !== "scroll" && Math.abs(e.deltaY) > 24) move(e.deltaY > 0 ? 1 : -1); };
    const key = (e: KeyboardEvent) => {
      if ((e.target as Element).closest?.("input,dialog,[data-arrows]")) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") move(1);
      if (e.key === "ArrowLeft" || e.key === "PageUp") move(-1);
    };
    el.addEventListener("pointerdown", down); el.addEventListener("pointerup", up);
    el.addEventListener("wheel", wheel, { passive: true }); window.addEventListener("keydown", key);
    return () => { el.removeEventListener("pointerdown", down); el.removeEventListener("pointerup", up); el.removeEventListener("wheel", wheel); window.removeEventListener("keydown", key); };
  }, [scene, go]);

  const View = current.View;
  return (
    <MotionConfig reducedMotion="user">
      <main ref={stage} className="stage" style={{ touchAction: current.gate === "scroll" ? "pan-y pinch-zoom" : "pinch-zoom" }}>
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[30%]"
          style={{ background: "radial-gradient(closest-side, rgb(92 27 36 / .62), rgb(50 16 22 / .5) 38%, rgb(28 10 14 / .32) 66%, transparent)" }}
          initial={{ opacity: 0, x: "0%", y: "14%" }}
          animate={{ x: current.light[0], y: current.light[1], opacity: current.light[2] }}
          transition={{ duration: 3.2, ease: [0.3, 0, 0.2, 1] }}
        />
        <div className="vignette" aria-hidden="true" />

        <AnimatePresence>
          <motion.section
            key={scene}
            data-scene={scene}
            tabIndex={-1}
            aria-label={current.name}
            className="absolute inset-0 z-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 1.3, delay: scene === 0 && reached === 0 ? 0 : 0.45 } }}
            exit={{ opacity: 0, scale: 1.03, pointerEvents: "none", transition: { duration: 0.9, ease: "easeIn" } }}
          >
            <View next={next} revisited={seen.current.has(scene)} showMarks={showMarks} />
          </motion.section>
        </AnimatePresence>

        <Atmosphere petals={current.petals} dust={current.dust} gust={gust} still={still} behind={current.gate === "scroll"} />
        <div className="absolute inset-0 z-20 overflow-hidden pointer-events-none" aria-hidden="true"><div className="grain" /></div>
        <Progress names={SCENES.map((s) => s.name)} scene={scene} reached={reached} go={go} hidden={!marks} faint={scene === 0 || scene === SCENES.length - 1} />
        <p className="turn-phone display italic">{content.site.turnPhone}</p>
      </main>
    </MotionConfig>
  );
}

"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { content } from "@/data/content";
import { useBeats } from "@/lib/useBeats";
import { Continue, Copy, Reveal, type SceneProps } from "./ui";

const GAPS = [2600, 4600, 3200] as const;

export function BloomingRose({ next, revisited }: SceneProps) {
  const t = content.rose;
  const reduced = useReducedMotion();
  const { beat, skip } = useBeats(GAPS, revisited ? 0.35 : 1);
  const video = useRef<HTMLVideoElement>(null);
  // If the phone refuses to play video (Low Power Mode, for instance) we dissolve to the open rose instead.
  const [stills, setStills] = useState(false);

  useEffect(() => {
    if (reduced) { setStills(true); return; }
    const v = video.current!;
    v.muted = true;
    if (revisited) v.playbackRate = 1.6;
    let started = false;
    const onTime = () => { if (v.currentTime > 0.05) started = true; };
    const fail = () => setStills(true);
    v.addEventListener("timeupdate", onTime); v.addEventListener("error", fail);
    v.play().catch((e: DOMException) => { if (e.name !== "AbortError") fail(); });
    const watchdog = setTimeout(() => { if (!started) fail(); }, 6000);
    return () => { clearTimeout(watchdog); v.removeEventListener("timeupdate", onTime); v.removeEventListener("error", fail); };
  }, [reduced, revisited]);

  const mask = "radial-gradient(58% 54% at 50% 42%, #000 58%, transparent 100%)";
  return (
    <div className="scene flex flex-col items-center" onClick={skip}>
      <motion.div
        className="pointer-events-none absolute left-1/2 top-[1svh] aspect-[4/5] sm:top-[-3svh]"
        style={{ height: "min(74svh, 132vw)", x: "-50%", maskImage: mask, WebkitMaskImage: mask }}
        initial={{ scale: 1.04 }} animate={{ scale: 1 }} transition={{ duration: 12, ease: "easeOut" }}
        role="img" aria-label="A dark red rose slowly opening from bud to full bloom"
      >
        {!reduced && <video ref={video} className="absolute inset-0 h-full w-full" src="/videos/rose-bloom.mp4" poster="/images/scene/rose-bud.webp" muted playsInline preload="auto" disablePictureInPicture tabIndex={-1} aria-hidden="true" />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {stills && <motion.img src="/images/scene/rose-bloom.webp" alt="" className="absolute inset-0 h-full w-full" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 4 }} />}
      </motion.div>

      <div className="relative mt-auto flex min-h-[9.5rem] w-full max-w-xl flex-col items-center justify-end text-center" aria-live="polite">
        <div className="flex min-h-[5.5rem] items-center justify-center">
          <AnimatePresence mode="wait">
            {beat === 1 && <Reveal key="1" className="display !text-[clamp(1.6rem,6.4vw,2.7rem)]"><Copy>{t.first}</Copy></Reveal>}
            {beat >= 2 && <Reveal key="2" className="display !text-[clamp(1.6rem,6.4vw,2.7rem)]"><Copy>{t.second}</Copy></Reveal>}
          </AnimatePresence>
        </div>
        <div className="mt-3 min-h-[3.8rem]">{beat >= 3 && <Continue label={t.next} onClick={next} />}</div>
      </div>
    </div>
  );
}

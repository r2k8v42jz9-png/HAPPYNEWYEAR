"use client";
import { AnimatePresence, motion } from "motion/react";
import { content } from "@/data/content";
import { useBeats } from "@/lib/useBeats";
import { Copy, EASE, Reveal, type SceneProps } from "./ui";

const GAPS = [1100, 2500, 3600, 2300] as const;

export function OpeningScene({ next, revisited }: SceneProps) {
  const { beat, skip } = useBeats(GAPS, revisited ? 0.3 : 1);
  const t = content.opening;
  return (
    <div className="scene flex flex-col items-center text-center" onClick={skip}>
      {/* The rose is lit in two passes: first a silhouette, then the key light finds it. */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 aspect-[4/5]"
        style={{ height: "min(96svh, 155vw)", bottom: "min(-7svh, -3rem)", x: "-50%" }}
        initial={{ opacity: 0, scale: 1.05 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 7, delay: 0.4, ease: "easeOut" }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/scene/rose-opening.webp" alt="" fetchPriority="high" className="h-full w-full" style={{ maskImage: "linear-gradient(#000 60%, transparent 92%)", WebkitMaskImage: "linear-gradient(#000 60%, transparent 92%)" }} />
      </motion.div>

      <div className="relative flex h-[46svh] w-full flex-col items-center justify-center" aria-live="polite">
        <div className="absolute top-[14%] min-h-6">
          {beat >= 1 && <Reveal className="support tracking-[.06em] text-gold"><Copy>{t.date}</Copy></Reveal>}
        </div>
        <AnimatePresence mode="wait">
          {beat === 2 && <Reveal key="a" className="display"><Copy>{t.line}</Copy></Reveal>}
          {beat >= 3 && <Reveal key="b" className="display"><Copy>{t.invitation}</Copy></Reveal>}
        </AnimatePresence>
      </div>

      <div className="absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5rem)] z-10 flex justify-center">
        {beat >= 4 && (
          <motion.button
            type="button"
            className="cta"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.6, ease: EASE }}
            onClick={(e) => { e.stopPropagation(); next(); }}
          >
            <span><Copy>{t.button}</Copy></span>
          </motion.button>
        )}
      </div>
    </div>
  );
}

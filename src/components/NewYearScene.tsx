"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { content } from "@/data/content";
import { useBeats } from "@/lib/useBeats";
import { Fireworks } from "./Fireworks";
import { Continue, Copy, EASE, Reveal, type SceneProps } from "./ui";

/* 1 ends · 2 begins · 3 welcome · 4 promise · 5 wish · 6 greeting · 7 continue */
const GAPS = [1300, 3600, 3600, 5200, 4600, 6200, 3000] as const;

export function NewYearScene({ next, revisited }: SceneProps) {
  const t = content.newYear;
  const still = useReducedMotion() ?? false;
  const { beat, skip } = useBeats(GAPS, revisited ? 0.4 : 1);
  const turned = beat >= 2, lit = beat >= 3, after = beat >= 4;
  const level = beat < 2 ? 0 : beat === 2 ? 1 : beat === 3 ? 3 : 2;

  return (
    <div className="absolute inset-0" onClick={skip}>
      <motion.div aria-hidden="true" className="absolute inset-0" style={{ background: "radial-gradient(90% 42% at 50% 80%, rgb(134 44 40 / .5), rgb(60 18 24 / .34) 50%, transparent)" }} initial={{ opacity: 0.25 }} animate={{ opacity: lit ? 1 : turned ? 0.6 : 0.25 }} transition={{ duration: 4 }} />
      <Fireworks level={level} still={still} />

      <div className="scene pointer-events-none flex flex-col items-center text-center">
        <div className="relative flex h-[66svh] w-full flex-col items-center justify-center">
          {/* the year itself */}
          <motion.div
            className="absolute flex flex-col items-center"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: beat === 0 ? 0 : after ? 0.13 : lit ? 1 : turned ? 0.72 : 0.34, scale: after ? 1.12 : lit ? 1.03 : 1, y: after ? "-2svh" : "-5svh" }}
            transition={{ duration: after ? 2.6 : 2, ease: EASE }}
          >
            <div className="absolute bottom-full mb-[1.5svh] whitespace-nowrap" aria-live="polite">
              <AnimatePresence>{beat === 3 && <Reveal key="w" duration={2} className="display italic text-cream"><Copy>{t.welcome}</Copy><span className="sr-only"> {t.newYear}.</span></Reveal>}</AnimatePresence>
            </div>
            <Year from={t.oldYear} to={t.newYear} turned={turned} lit={lit} />
          </motion.div>

          <div className="absolute inset-x-0 top-[72%] flex justify-center" aria-live="polite">
            <AnimatePresence mode="wait">
              {beat === 1 && <Reveal key="1" className="display italic"><Copy>{t.ends}</Copy></Reveal>}
              {beat === 2 && <Reveal key="2" className="display italic"><Copy>{t.begins}</Copy></Reveal>}
            </AnimatePresence>
          </div>
          <div className="relative flex max-w-2xl items-center justify-center [text-shadow:0_0_28px_rgb(9_8_9/.95),0_0_10px_rgb(9_8_9/.7)]" aria-live="polite">
            <AnimatePresence mode="wait">
              {beat === 4 && <Reveal key="4" className="display"><Copy>{t.promise}</Copy></Reveal>}
              {beat === 5 && <Reveal key="5" className="display !text-[clamp(1.6rem,6.3vw,2.7rem)] !leading-[1.3]"><Copy>{t.wish}</Copy></Reveal>}
              {beat >= 6 && <Reveal key="6" duration={2.4} className="display !text-[clamp(2.4rem,10.5vw,5rem)] !leading-[1.05] text-[#ecd6ab]"><Copy>{t.greeting}</Copy></Reveal>}
            </AnimatePresence>
          </div>
        </div>
        <div className="pointer-events-auto mt-auto min-h-[3.8rem]">{beat >= 7 && <Continue label={t.next} onClick={next} />}</div>
      </div>
    </div>
  );
}

/** Digits shared by both years stay; the ones that differ drift away like smoke and are replaced. */
function Year({ from, to, turned, lit }: { from: string; to: string; turned: boolean; lit: boolean }) {
  return (
    <div className={`numerals relative flex transition-[text-shadow] duration-[2500ms] ${lit ? "lit" : ""}`} aria-hidden="true">
      {to.split("").map((d, i) => (
        <span key={i} className="relative inline-block">
          <span className="invisible">{d}</span>
          <AnimatePresence initial={false}>
            <motion.span
              key={turned ? d : (from[i] ?? d)}
              className="absolute inset-0 text-center"
              initial={{ opacity: 0, y: "38%", filter: "blur(14px)" }}
              animate={{ opacity: 1, y: "0%", filter: "blur(0px)" }}
              exit={{ opacity: 0, y: "-42%", filter: "blur(16px)" }}
              transition={{ duration: 2.2, ease: EASE }}
            >
              {turned ? d : (from[i] ?? d)}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </div>
  );
}

"use client";
import { motion } from "motion/react";
import { content } from "@/data/content";
import { useBeats } from "@/lib/useBeats";
import { Copy, Reveal, type SceneProps } from "./ui";

const GAPS = [1700, 2600, 4400, 3400] as const;

export function FinalMessage({ revisited }: SceneProps) {
  const t = content.final;
  const { beat, skip } = useBeats(GAPS, revisited ? 0.35 : 1);
  return (
    <div className="scene flex flex-col items-center justify-center text-center" onClick={skip}>
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -top-[38svh] left-1/2 h-[95svh] w-[150vw] max-w-[1200px] -translate-x-1/2"
        style={{ background: "radial-gradient(closest-side, rgb(201 166 107 / .3), rgb(150 90 60 / .13) 42%, transparent)" }}
        initial={{ opacity: 0 }} animate={{ opacity: beat >= 2 ? 1 : 0.35 }} transition={{ duration: 5 }}
      />
      <div className="relative max-w-2xl" aria-live="polite">
        <div className="display min-h-[2.3em]">{beat >= 1 && <Reveal duration={2.2}><Copy>{t.first}</Copy></Reveal>}</div>
        <div className="display mt-2 min-h-[1.2em] italic text-gold">{beat >= 2 && <Reveal duration={2.4}><Copy>{t.second}</Copy></Reveal>}</div>
        <div className="mx-auto mt-[6svh] min-h-16 max-w-[19rem] font-serif text-[1.3rem] leading-snug text-cream/85 sm:max-w-md sm:text-2xl">{beat >= 3 && <Reveal duration={2.2}><Copy>{t.thanks}</Copy></Reveal>}</div>
      </div>
      <div className="absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+4.25rem)] min-h-16">
        {beat >= 4 && (
          <Reveal duration={2.6}>
            <p className="support !text-[.8125rem]"><Copy>{t.madeWith}</Copy></p>
            {t.signature && <p className="mt-1 font-hand text-xl text-rose"><Copy>{t.signature}</Copy></p>}
          </Reveal>
        )}
      </div>
    </div>
  );
}

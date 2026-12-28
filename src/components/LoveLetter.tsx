"use client";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { content } from "@/data/content";
import { Continue, Copy, EASE, type SceneProps } from "./ui";

export function LoveLetter({ next, revisited, showMarks }: SceneProps) {
  const t = content.letter;
  const reduced = useReducedMotion();
  const instant = revisited || !!reduced;
  const [flat, setFlat] = useState(instant);
  const page = useRef<HTMLDivElement>(null);

  // The paper has the screen to itself until the reader reaches its end.
  useEffect(() => {
    const el = page.current!;
    const check = () => showMarks(el.scrollTop + el.clientHeight > el.scrollHeight - 40);
    check();
    el.addEventListener("scroll", check, { passive: true });
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => { el.removeEventListener("scroll", check); ro.disconnect(); showMarks(true); };
  }, [showMarks]);

  const pace = instant ? 0.12 : 0.62;
  const ink = (i: number) => ({
    initial: { opacity: 0, filter: "blur(3px)" },
    animate: flat ? { opacity: 1, filter: "blur(0px)" } : {},
    transition: { duration: instant ? 0.6 : 1.5, delay: 0.2 + i * pace, ease: "easeOut" as const },
  });
  const end = t.paragraphs.length + 1;

  return (
    <div ref={page} className="scrolly absolute inset-0" style={{ perspective: 1500 }} tabIndex={0} role="group" aria-label="Letter">
      <div className="mx-auto flex min-h-full w-full max-w-[640px] flex-col items-center justify-center px-4 pb-[calc(env(safe-area-inset-bottom)+4.5rem)] pt-[max(env(safe-area-inset-top),2.25rem)]">
        <motion.article
          className="relative w-full text-ink"
          initial={{ y: instant ? 0 : 70, scale: instant ? 1 : 0.86, rotate: 0 }}
          animate={{ y: 0, scale: 1, rotate: -0.6 }}
          transition={{ duration: 2.2, ease: EASE }}
          style={{ transformStyle: "preserve-3d" }}
        >
          {/* While unfolding, three hinged panels stand in for the sheet. */}
          <div aria-hidden="true" className="absolute inset-0" style={{ transformStyle: "preserve-3d" }}>
            {flat ? (
              <div className="paper absolute inset-0 rounded-[2px] shadow-[0_30px_60px_-12px_rgb(0_0_0/.85)]">
                <div className="absolute inset-0 bg-[radial-gradient(110%_80%_at_30%_10%,rgb(255_248_232/.22),transparent_55%,rgb(74_44_32/.26))]" />
                <div className="crease absolute inset-x-0 top-1/3 -translate-y-1/2" />
                <div className="crease absolute inset-x-0 top-2/3 -translate-y-1/2" />
              </div>
            ) : (
              <Fold top z={0} delay={0}>
                <Fold z={1} delay={0.45}>
                  <Fold z={2} delay={1.25} onDone={() => setFlat(true)} />
                </Fold>
              </Fold>
            )}
          </div>

          <div className="relative px-[9%] pb-[8%] pt-[10%] font-serif text-[1.22rem] leading-[1.52] sm:px-[12%] sm:text-[1.4rem]">
            <motion.p className="mb-5 font-hand text-[1.75rem] leading-tight text-crimson sm:text-[2.1rem]" {...ink(0)}><Copy>{t.greeting}</Copy></motion.p>
            {t.paragraphs.map((p, i) => (
              <motion.p key={i} className="mb-[.85em]" {...ink(i + 1)}><Copy>{p}</Copy></motion.p>
            ))}
            <motion.p className="mt-7" {...ink(end)}><Copy>{t.closing}</Copy></motion.p>
            {/* the signature is written, left to right */}
            <motion.p
              className="-ml-2 w-fit -rotate-3 py-3 pl-2 pr-6 font-hand text-[2.1rem] leading-tight text-crimson sm:text-[2.6rem]"
              initial={{ clipPath: "inset(0 100% 0 0)" }}
              animate={flat ? { clipPath: "inset(0 0% 0 0)" } : {}}
              transition={{ duration: instant ? 0.6 : 2.1, delay: 0.7 + end * pace, ease: [0.45, 0.1, 0.5, 0.95] }}
            >
              <Copy>{t.signature}</Copy>
            </motion.p>
          </div>
        </motion.article>
        <div className="mt-7 min-h-16">{flat && <Continue label={t.next} onClick={next} delay={instant ? 0.4 : 2.4 + end * pace} />}</div>
      </div>
    </div>
  );
}

/** One third of the folded sheet, hinged to the one above it. */
function Fold({ top, z, delay, onDone, children }: { top?: boolean; z: number; delay: number; onDone?: () => void; children?: React.ReactNode }) {
  return (
    <motion.div
      className={`absolute inset-x-0 origin-top ${top ? "top-0 h-1/3" : "top-full h-full"}`}
      style={{ transformStyle: "preserve-3d" }}
      initial={top ? false : { rotateX: z === 1 ? -176 : 174 }}
      animate={top ? {} : { rotateX: 0 }}
      transition={{ duration: 1.35, delay: 0.35 + delay, ease: [0.4, 0, 0.2, 1] }}
      onAnimationComplete={onDone}
    >
      <div className="paper absolute inset-0" style={{ backgroundPosition: `0 ${-z * 200}px` }}>
        {!top && <motion.div className="absolute inset-0 bg-[#2a140e]" initial={{ opacity: 0.55 }} animate={{ opacity: 0 }} transition={{ duration: 1.3, delay: 0.4 + delay }} />}
      </div>
      {children}
    </motion.div>
  );
}

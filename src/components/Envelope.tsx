"use client";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { content } from "@/data/content";
import { Copy, EASE, Reveal, type SceneProps } from "./ui";

const FLAP = "polygon(0 0, 100% 0, 53.5% 95%, 51.5% 99%, 50% 100%, 48.5% 99%, 46.5% 95%)";
const CRUMBS = [[-58, 40, 7], [-34, 66, 5], [12, 74, 6], [47, 52, 8], [66, 18, 4], [-70, 6, 4]];

export function Envelope({ next }: SceneProps) {
  const t = content.envelope;
  const reduced = useReducedMotion();
  const [opening, setOpening] = useState(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  // One set of physical quantities drives everything
  const flap = useMotionValue(0);      // degrees the flap has lifted
  const press = useMotionValue(1);     // seal under a fingertip
  const glint = useMotionValue(0);
  const crumbs = useMotionValue(0);
  const rise = useMotionValue(0);      // 0 letter inside, 1 letter out
  const approach = useMotionValue(0);  // 0 on the table, 1 in your hands

  const flapT = useTransform(flap, (d) => `perspective(1100px) rotateX(${d}deg)`);
  const outside = useTransform(flap, (d) => (d < 90 ? 1 : 0));
  const inside = useTransform(flap, (d) => (d < 90 ? 0 : 1));
  const flapZ = useTransform(flap, (d) => (d < 90 ? 5 : 1));
  const shade = useTransform(flap, [0, 60, 90, 130, 180], [0, 0.34, 0.6, 0.34, 0.08]);
  const flapShadow = useTransform(flap, [0, 70], [0.5, 0]);
  const crumbO = useTransform(crumbs, [0, 0.05, 0.7, 1], [0, 1, 1, 0]);
  const letterY = useTransform([rise, approach], ([r, a]: number[]) => `${-r * 74 - a * 112}%`);
  const letterScale = useTransform(approach, [0, 1], [1, 1.2]);
  const envY = useTransform([rise, approach], ([r, a]: number[]) => r * 46 + a * 190);
  const envO = useTransform(approach, [0, 0.75], [1, 0]);

  const open = async () => {
    if (opening) return;
    setOpening(true);
    if (reduced) { setTimeout(() => alive.current && next(), 500); return; }
    await animate(press, 0.92, { duration: 0.2, ease: "easeOut" });
    animate(glint, [0, 1, 0], { duration: 1.1, ease: "easeInOut" });
    animate(crumbs, 1, { duration: 1.1, ease: [0.2, 0.6, 0.6, 1] });
    await animate(press, 1.03, { duration: 0.45, ease: [0.2, 1.3, 0.4, 1] });
    await animate(flap, 180, { duration: 1.5, ease: [0.45, 0.02, 0.25, 1] });
    await animate(rise, 1, { duration: 1.5, ease: [0.3, 0, 0.15, 1] });
    if (!alive.current) return;
    animate(approach, 1, { duration: 1.3, ease: [0.5, 0, 0.3, 1] });
    setTimeout(() => alive.current && next(), 620);
  };

  return (
    <div className="scene flex flex-col items-center justify-center gap-[5.5svh] text-center">
      <motion.div animate={{ opacity: opening ? 0 : 1 }} transition={{ duration: 0.7 }}>
        <Reveal delay={0.9}><h1 className="display"><Copy>{t.title}</Copy></h1></Reveal>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 46, rotate: -4 }} animate={{ opacity: 1, y: 0, rotate: opening ? 0 : -1.6 }} transition={{ duration: 1.9, ease: EASE, delay: opening ? 0 : 0.25 }}>
        <motion.div className="env" style={{ y: envY }}>
          {/* soft contact shadow */}
          <motion.div aria-hidden="true" className="inset-x-[3%] -bottom-[7%] h-[22%] rounded-[50%] bg-black/70 blur-xl" style={{ opacity: envO }} />
          {/* back panel with patterned lining */}
          <motion.div aria-hidden="true" className="liner inset-0 z-0 rounded-[3px]" style={{ opacity: envO }}>
            <div className="env-face bg-gradient-to-b from-black/10 to-black/60" />
          </motion.div>
          {/* the letter */}
          <motion.div aria-hidden="true" className="paper inset-x-[5%] top-[5%] z-[2] h-[90%] rounded-[2px] shadow-[0_-3px_14px_rgb(0_0_0/.35)]" style={{ y: letterY, scale: letterScale }}>
            <div className="env-face bg-gradient-to-b from-transparent via-transparent to-[#6b4a36]/30" />
            <div className="crease absolute inset-x-0 top-[46%]" />
          </motion.div>

          {/* front pocket: two side flaps, then the bottom flap folded over them */}
          <motion.div aria-hidden="true" className="inset-0 z-[3]" style={{ opacity: envO }}>
            <div className="env-face paper rounded-[3px]" style={{ clipPath: "polygon(0 0, 51% 53%, 0 100%)" }}><div className="env-face bg-gradient-to-r from-[#6b3f28]/20 to-[#4a2416]/50" /></div>
            <div className="env-face paper rounded-[3px]" style={{ clipPath: "polygon(100% 0, 49% 53%, 100% 100%)" }}><div className="env-face bg-gradient-to-l from-[#5c3422]/38 to-[#3c1c12]/62" /></div>
            <div className="env-face" style={{ filter: "drop-shadow(0 -2px 3px rgb(50 24 14 / .55))" }}>
              <div className="env-face paper rounded-b-[3px]" style={{ clipPath: "polygon(0 100%, 46.5% 47%, 48.5% 45.4%, 50% 45%, 51.5% 45.4%, 53.5% 47%, 100% 100%)", backgroundPosition: "-120px -60px" }}><div className="env-face bg-gradient-to-t from-[#5a3828]/30 via-transparent to-white/10" /></div>
            </div>
          </motion.div>

          {/* shadow the closed flap throws on the pocket */}
          <motion.div aria-hidden="true" className="inset-x-0 top-[3%] z-[4] h-[64%] blur-[5px]" style={{ opacity: flapShadow }}><div className="h-full w-full bg-[#2a120c]" style={{ clipPath: FLAP }} /></motion.div>

          {/* top flap */}
          <motion.div className="inset-x-0 top-0 h-[62%] origin-top" style={{ zIndex: flapZ, opacity: envO, transform: flapT }}>
            <motion.div aria-hidden="true" className="env-face" style={{ opacity: outside }}>
              <div className="env-face paper" style={{ clipPath: FLAP, backgroundPosition: "60px 90px" }}>
                <div className="env-face bg-gradient-to-b from-white/15 via-transparent to-[#5a3828]/25" />
                <motion.div className="env-face bg-[#1b0b08]" style={{ opacity: shade }} />
              </div>
              <svg className="env-face h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none"><path d="M0 0 46.500 95Q50 103 53.500 95L100 0" stroke="#fff6e4" strokeOpacity=".5" strokeWidth="1" vectorEffect="non-scaling-stroke" /></svg>
            </motion.div>
            <motion.div aria-hidden="true" className="env-face" style={{ opacity: inside }}>
              <div className="env-face paper" style={{ clipPath: FLAP }}>
                <div className="env-face liner" style={{ clipPath: "polygon(5% 0, 95% 0, 53% 88%, 50% 91%, 47% 88%)" }} />
                <motion.div className="env-face bg-[#1b0b08]" style={{ opacity: shade }} />
              </div>
            </motion.div>

            {/* wax seal, fixed to the flap */}
            <motion.div className="absolute bottom-0 left-1/2 w-[27%] -translate-x-1/2 translate-y-[46%]" style={{ opacity: outside }}>
              <motion.button type="button" onClick={open} disabled={opening} aria-label="Break the wax seal and open the letter" className="seal relative block aspect-square w-full rounded-full before:absolute before:-inset-3 before:rounded-full" style={{ scale: press }} whileHover={opening ? undefined : { rotate: -3 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/scene/seal.webp" alt="" draggable={false} className="h-full w-full select-none" />
                {!opening && !reduced && <motion.span aria-hidden="true" className="absolute inset-[4%] rounded-full bg-[radial-gradient(circle_at_32%_26%,rgb(255_214_170/.55),transparent_52%)]" animate={{ opacity: [0, 0.75, 0] }} transition={{ duration: 3.4, repeat: Infinity, delay: 2.4, repeatDelay: 1 }} />}
                <motion.span aria-hidden="true" className="absolute inset-[4%] rounded-full bg-[radial-gradient(circle_at_40%_32%,rgb(255_228_190/.8),transparent_62%)]" style={{ opacity: glint }} />
              </motion.button>
              {CRUMBS.map(([x, y, s], i) => <Crumb key={i} x={x} y={y} s={s} t={crumbs} o={crumbO} />)}
            </motion.div>
          </motion.div>
        </motion.div>
      </motion.div>

      <motion.div animate={{ opacity: opening ? 0 : 1 }} transition={{ duration: 0.7 }}>
        <Reveal delay={1.6} className="support mt-2"><Copy>{t.subtitle}</Copy></Reveal>
      </motion.div>
    </div>
  );
}

type MV = ReturnType<typeof useMotionValue<number>>;
function Crumb({ x, y, s, t, o }: { x: number; y: number; s: number; t: MV; o: MV }) {
  const tx = useTransform(t, (v) => v * x);
  const ty = useTransform(t, (v) => v * y * 0.35 + v * v * 90);
  const r = useTransform(t, (v) => v * x * 6);
  return <motion.span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 bg-[#7d1420]" style={{ width: s, height: s * 0.75, x: tx, y: ty, rotate: r, opacity: o, clipPath: "polygon(10% 20%, 60% 0, 100% 45%, 75% 100%, 15% 85%)" }} />;
}

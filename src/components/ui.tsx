"use client";
import { motion } from "motion/react";
import { Fragment, type ReactNode } from "react";

export type SceneProps = {
  next: () => void;
  revisited: boolean;
  /** Lets a scene hide the chapter marks while they would sit on top of its content. */
  showMarks: (visible: boolean) => void;
};

export const EASE = [0.22, 0.7, 0.2, 1] as const;

function Heart() {
  return (
    <svg className="heart" viewBox="0 0 40 36" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
      <path d="M20.5 33C10 25.500 3.500 18.500 4 11.500 4.500 3.500 15.500.5 20 11.500 23.500.5 35.500 1.500 36.500 9.500c.9 8-6 15.500-14.500 22.500" />
    </svg>
  );
}

const inked = (line: string) =>
  line.split("♡").map((part, j) => (
    <Fragment key={j}>
      {j > 0 && <Heart />}
      {part}
    </Fragment>
  ));

/** Renders editable copy: \n becomes a (balanced) new line, ♡ becomes the drawn heart. */
export function Copy({ children }: { children: string }): ReactNode {
  const lines = children.split("\n");
  if (lines.length === 1) return inked(children);
  return lines.map((line, i) => <span key={i} className="block text-balance">{inked(line)}{" "}</span>);
}

/** The one text entrance used throughout: words surface out of soft focus. */
export function Reveal({ children, className, delay = 0, duration = 1.6 }: { children: ReactNode; className?: string; delay?: number; duration?: number }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 10, filter: "blur(7px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      exit={{ opacity: 0, y: -8, filter: "blur(5px)", transition: { duration: 0.8 } }}
      transition={{ duration, delay, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}

export function Continue({ label, onClick, delay = 0 }: { label: string; onClick: () => void; delay?: number }) {
  return (
    <motion.button
      type="button"
      className="continue"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1.4, delay }}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
    >
      <span><Copy>{label}</Copy></span>
    </motion.button>
  );
}

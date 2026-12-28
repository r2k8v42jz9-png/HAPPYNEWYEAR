"use client";
import { ChevronLeft } from "lucide-react";

/** Eight small marks, like chapter ticks on a film reel. Only places already visited can be returned to. */
export function Progress({ names, scene, reached, go, faint, hidden }: { names: string[]; scene: number; reached: number; go: (n: number) => void; faint: boolean; hidden: boolean }) {
  return (
    <nav
      aria-label="Chapters"
      className={`absolute inset-x-0 bottom-0 z-30 flex items-center justify-center transition-opacity duration-700 focus-within:opacity-100 ${hidden ? "pointer-events-none opacity-0" : faint ? "opacity-30" : "opacity-100"}`}
      style={{ paddingBottom: "max(env(safe-area-inset-bottom), .5rem)" }}
    >
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[190%] bg-gradient-to-t from-night/90 via-night/55 to-transparent" />
      <button type="button" aria-label="Go back" onClick={() => go(scene - 1)} disabled={scene === 0} className="grid h-11 w-9 place-items-center text-cream/60 transition-opacity duration-700 disabled:opacity-0">
        <ChevronLeft size={16} strokeWidth={1.25} />
      </button>
      {names.map((name, i) => (
        <button key={name} type="button" aria-label={name} aria-current={i === scene ? "step" : undefined} disabled={i > reached} onClick={() => go(i)} className="grid h-11 w-7 place-items-center disabled:cursor-default">
          <span className={`block w-px transition-all duration-1000 ${i === scene ? "h-4 bg-gold" : i <= reached ? "h-2 bg-cream/55" : "h-1 bg-cream/25"}`} />
        </button>
      ))}
      <span className="w-9" />
    </nav>
  );
}

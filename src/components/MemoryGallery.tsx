"use client";
import { AnimatePresence, motion, type PanInfo } from "motion/react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { content, type Memory } from "@/data/content";
import { Continue, Copy, EASE, Reveal, type SceneProps } from "./ui";

const TILT = [-3.2, 2.4, -1.6, 3.4, -2.6, 1.8];
const tilt = (i: number) => TILT[i % TILT.length];
const wrap = (i: number, n: number) => ((i % n) + n) % n;

export function MemoryGallery({ next }: SceneProps) {
  const t = content.memories;
  const [missing, setMissing] = useState<ReadonlySet<string>>(new Set());
  const photos = useMemo(() => (t.showEmptySlots ? t.photos : t.photos.filter((p) => !missing.has(p.src))), [t, missing]);
  const [raw, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const [open, setOpen] = useState(false);
  const n = photos.length;
  const index = n ? wrap(raw, n) : 0;
  const dragged = useRef(false);

  const fail = useCallback((src: string) => setMissing((m) => (m.has(src) ? m : new Set(m).add(src))), []);
  const turn = useCallback((d: number) => { setDir(d); setIndex((i) => wrap(i + d, n)); }, [n]);
  const pick = (i: number) => { if (i !== index) { setDir(i > index ? 1 : -1); setIndex(i); } };
  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (n > 1 && (Math.abs(info.offset.x) > 60 || Math.abs(info.velocity.x) > 450)) turn(info.offset.x < 0 ? 1 : -1);
    setTimeout(() => { dragged.current = false; }, 60);
  };

  return (
    <div className="scene flex flex-col items-center justify-between overflow-hidden text-center">
      <div aria-hidden="true" className="filmstrip pointer-events-none absolute left-[-20%] top-[34%] h-[150px] w-[140%] -rotate-[17deg] opacity-80" />

      <Reveal delay={0.7} className="relative pt-[1.5svh]"><h1 className="display !text-[clamp(1.6rem,6.6vw,2.8rem)]"><Copy>{t.title}</Copy></h1></Reveal>

      {n > 0 && (
        <div
          className="relative flex w-full flex-1 items-center justify-center"
          data-arrows
          onKeyDown={(e) => { if (e.key === "ArrowRight") turn(1); if (e.key === "ArrowLeft") turn(-1); }}
        >
          {/* prints resting underneath */}
          {n > 1 && [2, 1].map((o) => (
            <motion.div key={`${o}-${index}`} aria-hidden="true" className="polaroid absolute aspect-[1/1.19] w-[min(66vw,41svh,350px)] p-[3.2%]" initial={{ opacity: 0, rotate: tilt(index + o) }} animate={{ opacity: 1, rotate: tilt(index + o) * 2.3, x: o === 1 ? 14 : -16, y: o * 5 }} transition={{ duration: 0.9, ease: EASE }}>
              <div className="h-[82%] w-full bg-[#1a0d0f]" />
            </motion.div>
          ))}
          <AnimatePresence custom={dir} initial={false} mode="popLayout">
            <motion.button
              key={photos[index].src}
              type="button"
              data-noswipe
              aria-label={missing.has(photos[index].src) ? undefined : `Open photograph ${index + 1} of ${n}${photos[index].caption ? `: ${photos[index].caption}` : ""}`}
              className="polaroid relative aspect-[1/1.19] w-[min(66vw,41svh,350px)] cursor-grab p-[14px] pb-0 active:cursor-grabbing"
              custom={dir}
              variants={{
                enter: (d: number) => ({ x: d * 260, rotate: d * 16, opacity: 0 }),
                rest: { x: 0, rotate: tilt(index), opacity: 1 },
                leave: (d: number) => ({ x: d * -300, rotate: d * -18, opacity: 0 }),
              }}
              initial="enter" animate="rest" exit="leave"
              transition={{ duration: 0.85, ease: EASE }}
              drag={n > 1 ? "x" : false} dragSnapToOrigin dragElastic={0.7} dragConstraints={{ left: 0, right: 0 }}
              onDragStart={() => { dragged.current = true; }} onDragEnd={onDragEnd}
              onClick={() => { if (!dragged.current) setOpen(true); }}
            >
              <span className="flex h-full flex-col">
                <span className="relative block aspect-square w-full overflow-hidden bg-[#14090b]">
                  <Photo photo={photos[index]} missing={missing.has(photos[index].src)} onMissing={fail} sizes="(max-width: 640px) 66vw, 350px" priority />
                </span>
                <Caption photo={photos[index]} />
              </span>
            </motion.button>
          </AnimatePresence>
        </div>
      )}

      {n > 1 && (
        <div data-noswipe className="scrolly relative flex max-w-full gap-1 overflow-x-auto overflow-y-visible px-3 py-3" style={{ touchAction: "pan-x" }}>
          {photos.map((p, i) => (
            <Thumb key={p.src} photo={p} i={i} active={i === index} missing={missing.has(p.src)} onMissing={fail} onClick={() => pick(i)} />
          ))}
        </div>
      )}
      <div className="relative min-h-[3.8rem]"><Continue label={t.next} onClick={next} delay={3} /></div>

      {open && n > 0 && <Lightbox photos={photos} index={index} missing={missing} onMissing={fail} turn={turn} close={() => setOpen(false)} />}
    </div>
  );
}

function Caption({ photo }: { photo: Memory }) {
  return (
    <span className="flex flex-1 flex-col items-center justify-center text-ink">
      {photo.caption && <span className="font-hand text-[1.3rem] leading-tight"><Copy>{photo.caption}</Copy></span>}
      {photo.date && <span className="mt-0.5 font-sans text-[.6875rem] text-ink/65">{photo.date}</span>}
    </span>
  );
}

function Photo({ photo, missing, onMissing, sizes, priority, small, contain }: { photo: Memory; missing: boolean; onMissing: (src: string) => void; sizes: string; priority?: boolean; small?: boolean; contain?: boolean }) {
  const [ready, setReady] = useState(false);
  if (missing) return <Undeveloped src={photo.src} small={small} />;
  return (
    <>
      <Image
        src={photo.src} alt={photo.alt || photo.caption || "Photograph"} fill sizes={sizes} loading={priority ? "eager" : "lazy"} draggable={false}
        className={`select-none transition-opacity duration-1000 ${contain ? "object-contain" : "object-cover"} ${ready ? "opacity-100" : "opacity-0"}`}
        style={{ objectPosition: photo.focus ?? "50% 50%" }}
        onLoad={() => setReady(true)} onError={() => onMissing(photo.src)}
      />
      {!contain && <span aria-hidden="true" className="exposure absolute inset-0 bg-[linear-gradient(150deg,rgb(255_226_180/.12),transparent_45%,rgb(80_14_26/.16))]" />}
    </>
  );
}

/** An undeveloped print: shown until the real photograph is added. */
function Undeveloped({ src, small }: { src: string; small?: boolean }) {
  return (
    <span className="absolute inset-0 flex flex-col items-center justify-center bg-[radial-gradient(90%_80%_at_35%_25%,#4a1a22,#241014_60%,#150a0c)] p-4 text-center text-cream">
      {!small && (
        <>
          <span className="font-serif text-[1.35rem] italic leading-tight">A memory belongs here</span>
          <span className="mt-3 max-w-[15rem] text-[.75rem] leading-relaxed text-cream/75">Add your photo as<br /><span className="text-gold [overflow-wrap:anywhere]">public{src}</span></span>
        </>
      )}
      <span aria-hidden="true" className="exposure absolute inset-0" />
    </span>
  );
}

function Thumb({ photo, i, active, missing, onMissing, onClick }: { photo: Memory; i: number; active: boolean; missing: boolean; onMissing: (s: string) => void; onClick: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const el = ref.current, row = el?.parentElement;
    if (active && el && row) row.scrollTo({ left: el.offsetLeft - row.clientWidth / 2 + el.clientWidth / 2, behavior: "smooth" });
  }, [active]);
  return (
    <motion.button
      ref={ref} type="button" aria-label={`Show photograph ${i + 1}`} aria-current={active || undefined} onClick={onClick}
      className="polaroid relative h-[min(17vw,8.6svh,78px)] shrink-0 aspect-[1/1.16] p-[4px] pb-[10px]"
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: active ? 1 : 0.6, y: active ? -5 : 0, rotate: tilt(i + 1) * 1.3 }} transition={{ duration: 0.7, ease: EASE }}
    >
      <span className="relative block h-full w-full overflow-hidden bg-[#14090b]"><Photo photo={photo} missing={missing} onMissing={onMissing} sizes="80px" small /></span>
    </motion.button>
  );
}

function Lightbox({ photos, index, missing, onMissing, turn, close }: { photos: Memory[]; index: number; missing: ReadonlySet<string>; onMissing: (s: string) => void; turn: (d: number) => void; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close(); }, []);
  const p = photos[index];
  const many = photos.length > 1;
  const btn = "grid h-12 w-12 place-items-center text-cream/75 transition-colors hover:text-gold";
  return (
    <dialog
      ref={ref} aria-label="Photograph" onCancel={(e) => { e.preventDefault(); close(); }}
      onKeyDown={(e) => { if (e.key === "ArrowRight") turn(1); if (e.key === "ArrowLeft") turn(-1); }}
    >
      <motion.div className="flex h-full flex-col px-4 pb-[max(env(safe-area-inset-bottom),1rem)] pt-[max(env(safe-area-inset-top),.75rem)]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
        <div className="flex justify-end"><button type="button" aria-label="Close photograph" className={btn} onClick={close} autoFocus><X size={22} strokeWidth={1.2} /></button></div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.figure
            key={p.src} className="flex min-h-0 flex-1 flex-col items-center"
            initial={{ opacity: 0, scale: 0.975 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45, ease: EASE }}
            drag={many ? "x" : false} dragSnapToOrigin dragElastic={0.5} dragConstraints={{ left: 0, right: 0 }}
            onDragEnd={(_, i) => { if (Math.abs(i.offset.x) > 60) turn(i.offset.x < 0 ? 1 : -1); }}
          >
            <div className="relative min-h-0 w-full max-w-5xl flex-1">
              {missing.has(p.src)
                ? <div className="absolute left-1/2 top-1/2 aspect-square w-[min(88vw,60svh)] -translate-x-1/2 -translate-y-1/2"><Undeveloped src={p.src} /></div>
                : <Photo photo={p} missing={false} onMissing={onMissing} sizes="100vw" priority contain />}
            </div>
            <figcaption className="min-h-20 pt-4 text-center">
              {p.caption && <div className="font-hand text-2xl text-cream"><Copy>{p.caption}</Copy></div>}
              {p.date && <div className="support mt-1 !text-xs">{p.date}</div>}
            </figcaption>
          </motion.figure>
        </AnimatePresence>
        {many && (
          <div className="flex items-center justify-center gap-6">
            <button type="button" aria-label="Previous photograph" className={btn} onClick={() => turn(-1)}><ChevronLeft size={24} strokeWidth={1.2} /></button>
            <span className="font-serif text-lg text-cream/70" aria-live="polite">{index + 1} of {photos.length}</span>
            <button type="button" aria-label="Next photograph" className={btn} onClick={() => turn(1)}><ChevronRight size={24} strokeWidth={1.2} /></button>
          </div>
        )}
      </motion.div>
    </dialog>
  );
}

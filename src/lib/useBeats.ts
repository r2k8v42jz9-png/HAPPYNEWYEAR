"use client";
import { useCallback, useEffect, useState } from "react";

/**
 * A tiny film-editor's timeline: `beat` climbs from 0 as each cue time passes.
 * `skip` jumps to the next cue, so an impatient tap is always rewarded.
 * @param gaps milliseconds to wait before each successive beat
 * @param speed multiplier; revisited scenes play faster
 */
export function useBeats(gaps: readonly number[], speed = 1) {
  const [beat, setBeat] = useState(0);
  useEffect(() => {
    if (beat >= gaps.length) return;
    const t = setTimeout(() => setBeat((b) => b + 1), gaps[beat] * speed);
    return () => clearTimeout(t);
  }, [beat, gaps, speed]);
  const skip = useCallback(() => setBeat((b) => Math.min(b + 1, gaps.length)), [gaps]);
  return { beat, skip };
}

"use client";

import { useLineProgress } from "../speech";

/**
 * A character's line on screen. While the character is saying it, each word
 * lights up as it is spoken (like a sing-along), so children can follow along
 * and see who is talking. The whole line is always there to read.
 */
export function SpokenLine({ character, text, speaker, className = "" }: { character: string | null; text: string; speaker?: string; className?: string }) {
  const progress = useLineProgress(character, text);
  const words = text.split(/(\s+)/);
  // Each word lights up once the voice has reached its middle (by letters).
  const total = text.length || 1;
  const starts = words.map((_, i) => words.slice(0, i).join("").length);
  return (
    <p className={`text-xl leading-relaxed text-ink ${className}`} aria-live="polite">
      {speaker && <span className="sr-only">{speaker} says: </span>}
      {words.map((w, i) => {
        const mid = (starts[i] + w.length / 2) / total;
        if (!w.trim()) return w;
        const lit = progress !== null && progress >= mid;
        return (
          <span key={i} data-spoken={lit ? "yes" : undefined} className={lit ? "rounded-md bg-sun/45 text-navy" : progress !== null ? "text-ink/75" : undefined}>
            {w}
          </span>
        );
      })}
    </p>
  );
}

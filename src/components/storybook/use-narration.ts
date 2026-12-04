"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Read-to-me narration with the device's own speech voices. Only voices that
 * run on the device are used (no text leaves it), so on some devices
 * narration is unavailable. This is a stand-in until the approved, recorded
 * character voices exist; each character gets a slightly different pitch.
 */
export type Part = { speaker: string | null; speakerSlug: string | null; text: string };

const PITCH: Record<string, number> = { "ms-grace": 1.0, jordan: 0.9, maya: 1.15, cameron: 1.25, sofia: 1.1, elijah: 1.3 };

export function useNarration(rate: number) {
  const [available, setAvailable] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [partIndex, setPartIndex] = useState<number | null>(null);
  const [wordAt, setWordAt] = useState<{ start: number; end: number } | null>(null);
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const runRef = useRef(0);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const pick = () => {
      const local = window.speechSynthesis.getVoices().filter((v) => v.localService && v.lang.toLowerCase().startsWith("en"));
      voiceRef.current = local.find((v) => v.default) ?? local[0] ?? null;
      setAvailable(!!voiceRef.current);
    };
    pick();
    window.speechSynthesis.addEventListener("voiceschanged", pick);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", pick);
      window.speechSynthesis.cancel();
    };
  }, []);

  const stop = useCallback(() => {
    runRef.current++;
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
    setPartIndex(null);
    setWordAt(null);
  }, []);

  const speak = useCallback(
    (parts: Part[], onDone?: () => void) => {
      if (!voiceRef.current) return;
      stop();
      const run = runRef.current;
      setSpeaking(true);
      const next = (i: number) => {
        if (run !== runRef.current) return;
        if (i >= parts.length) {
          setSpeaking(false);
          setPartIndex(null);
          setWordAt(null);
          onDone?.();
          return;
        }
        const part = parts[i];
        const u = new SpeechSynthesisUtterance(part.text);
        u.voice = voiceRef.current;
        u.rate = rate;
        u.pitch = part.speakerSlug ? (PITCH[part.speakerSlug] ?? 1) : 1;
        u.onstart = () => run === runRef.current && (setPartIndex(i), setWordAt(null));
        u.onboundary = (e) => {
          if (run !== runRef.current || e.name !== "word") return;
          const rest = part.text.slice(e.charIndex);
          const len = e.charLength || rest.search(/\s|$/);
          setWordAt({ start: e.charIndex, end: e.charIndex + Math.max(len, 1) });
        };
        u.onend = () => next(i + 1);
        u.onerror = () => run === runRef.current && (setSpeaking(false), setPartIndex(null));
        window.speechSynthesis.speak(u);
      };
      next(0);
    },
    [rate, stop],
  );

  return { available, speaking, partIndex, wordAt, speak, stop };
}

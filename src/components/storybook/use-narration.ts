"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { clipUrl, loadVoiceClips, NARRATOR, playVoiceClip, stopVoiceClip } from "@/lib/voices";

/**
 * Read-to-me narration. A Crew line that has a recording plays in that
 * character's own voice (src/lib/voices.ts, docs/VOICES.md). Everything else
 * uses the device's own speech voices: only voices that run on the device are
 * used (no text leaves it), with a slightly different pitch per character.
 * On a device with neither, narration is unavailable.
 */
export type Part = {
  speaker: string | null;
  speakerSlug: string | null;
  text: string;
  /** This page's own finished recording, when the book has one. */
  clip?: string;
};

const PITCH: Record<string, number> = { "ms-grace": 1.0, jordan: 0.9, maya: 1.15, cameron: 1.25, sofia: 1.1, elijah: 1.3 };

export function useNarration(rate: number) {
  const [hasDeviceVoice, setHasDeviceVoice] = useState(false);
  const [clips, setClips] = useState<Set<string>>(() => new Set());
  const [speaking, setSpeaking] = useState(false);
  const [partIndex, setPartIndex] = useState<number | null>(null);
  const [wordAt, setWordAt] = useState<{ start: number; end: number } | null>(null);
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);
  const runRef = useRef(0);

  const available = hasDeviceVoice || clips.size > 0;

  useEffect(() => {
    let live = true;
    void loadVoiceClips().then((c) => live && setClips(c));
    return () => {
      live = false;
      stopVoiceClip();
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const pick = () => {
      const local = window.speechSynthesis.getVoices().filter((v) => v.localService && v.lang.toLowerCase().startsWith("en"));
      voiceRef.current = local.find((v) => v.default) ?? local[0] ?? null;
      setHasDeviceVoice(!!voiceRef.current);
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
    stopVoiceClip();
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
    setPartIndex(null);
    setWordAt(null);
  }, []);

  const speak = useCallback(
    (parts: Part[], onDone?: () => void) => {
      if (!voiceRef.current && clips.size === 0 && !parts.some((p) => p.clip)) return;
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
        const deviceVoice = () => {
          if (!voiceRef.current) return next(i + 1);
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
        // The character's own recorded voice, when this exact line has one.
        // A recording has no word timings, so the whole line is highlighted.
        // Words with no speaker are read by the narrator's recorded voice when there is one.
        const url = part.clip ?? clipUrl(clips, part.speakerSlug ?? NARRATOR, part.text);
        if (url) {
          setPartIndex(i);
          setWordAt(null);
          playVoiceClip(url, rate, () => next(i + 1), () => run === runRef.current && deviceVoice());
        } else deviceVoice();
      };
      next(0);
    },
    [rate, stop, clips],
  );

  return { available, hasDeviceVoice, speaking, partIndex, wordAt, speak, stop };
}

"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { clipPath, clipUrl, loadMouthShapes, loadVoiceClips, playVoiceClip, stopVoiceClip } from "@/lib/voices";

/**
 * Who is talking in Academy World right now, so the character's mouth moves in
 * time with the words and the words light up on screen as they are said.
 *
 * A line plays in the character's recorded voice when there is one (docs/VOICES.md),
 * timed by its mouth shapes (public/voices/mouths.json). Without a recording it
 * uses the device's own voice, and with sound off it is silent; either way the
 * mouth and the words still move at an easy reading pace, so a child who
 * can't hear still sees who is talking and what they say.
 */

/** X closed, B slightly open, C open, D wide open, E rounded. */
export type MouthShape = "X" | "B" | "C" | "D" | "E";

export type Speech = {
  /** Voice character id: "jordan", "ms-grace", ... */
  character: string;
  text: string;
  /** The recording that is playing, if any. */
  audio: HTMLAudioElement | null;
  /** One shape per frame for the recording; null when there is no recording. */
  shapes: string | null;
  fps: number;
  /** performance.now() when the line started (for lines without a recording). */
  start: number;
  /** Seconds the line takes without a recording (a gentle reading pace). */
  estimate: number;
};

let current: Speech | null = null;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setTimeout> | null = null;
let serial = 0;
/** Settles the promise of the line being said: true when it finished, false when it was stopped. */
let settle: ((finished: boolean) => void) | null = null;

function set(next: Speech | null) {
  current = next;
  for (const fn of listeners) fn();
}

export const speechStore = {
  get: () => current,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
};

/** The line being said, re-rendering when a line starts or ends. */
export function useSpeech(): Speech | null {
  return useSyncExternalStore(speechStore.subscribe, speechStore.get, () => null);
}

/** Seconds a line takes at a gentle pace (about 13 letters a second), for lines without a recording. */
export function readingTime(text: string): number {
  return Math.max(1.2, text.length / 13);
}

/** Stops whatever line is being said: recording, device voice and mouth. */
export function stopSpeaking() {
  serial++;
  settle?.(false);
  settle = null;
  if (timer) clearTimeout(timer);
  timer = null;
  stopVoiceClip();
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  if (current) set(null);
}

function deviceVoice(text: string, done: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  const u = new SpeechSynthesisUtterance(text.replace(/["“”]/g, ""));
  u.rate = 0.9;
  u.onend = done;
  u.onerror = done;
  window.speechSynthesis.speak(u);
  return true;
}

/**
 * A character says one line: their recording if there is one, else the device
 * voice; with sound off, silently (the mouth and words still move). Resolves
 * true when the line finished, false if it was stopped.
 */
export function sayLine(character: string, text: string, soundOn: boolean): Promise<boolean> {
  stopSpeaking();
  const mine = ++serial;
  return new Promise<boolean>((resolve) => {
    settle = resolve;
    void Promise.all([loadVoiceClips(), loadMouthShapes()]).then(([clips, mouths]) => {
      if (mine !== serial) return; // another line started meanwhile
      const finish = () => {
        if (mine !== serial) return;
        settle = null;
        set(null);
        resolve(true);
      };
      const estimate = readingTime(text);
      const base = { character, text, fps: mouths.fps || 30, start: performance.now(), estimate };
      const url = soundOn ? clipUrl(clips, character, text) : null;
      if (url) {
        const shapes = mouths.clips[clipPath(character, text)]?.shapes ?? null;
        const audio = playVoiceClip(url, 1, finish, () => {
          if (mine !== serial) return;
          // The recording couldn't play (offline?): use the device voice instead.
          set({ ...base, audio: null, shapes: null, start: performance.now() });
          if (!deviceVoice(text, finish)) timer = setTimeout(finish, estimate * 1000);
        });
        set({ ...base, audio, shapes });
        return;
      }
      set({ ...base, audio: null, shapes: null });
      if (!(soundOn && deviceVoice(text, finish))) timer = setTimeout(finish, estimate * 1000);
    });
  });
}

/** Several lines one after another (stops if anything else starts talking). */
export async function sayLines(character: string, texts: string[], soundOn: boolean) {
  for (const text of texts) {
    if (!(await sayLine(character, text, soundOn))) return;
    await new Promise((r) => setTimeout(r, 350));
  }
}

/** How far into the line we are, in seconds, and the line's whole length. */
function clock(s: Speech, now: number): { t: number; length: number } {
  if (s.audio && s.shapes) return { t: s.audio.currentTime, length: s.shapes.length / s.fps };
  return { t: (now - s.start) / 1000, length: s.estimate };
}

/** A made-up but natural mouth for a line without a recording, from its letters. */
function letterShape(ch: string): MouthShape {
  const c = ch.toLowerCase();
  if ("a".includes(c)) return "D";
  if ("ei".includes(c)) return "C";
  if ("ouwy".includes(c)) return "E";
  if ("mbp .,!?;:'\"-".includes(c)) return "X";
  return "B";
}

/** The mouth shape at this moment (performance.now()). */
export function mouthAt(s: Speech, now: number): MouthShape {
  const { t, length } = clock(s, now);
  if (t < 0 || t >= length) return "X";
  if (s.audio && s.shapes) return (s.shapes[Math.floor(t * s.fps)] as MouthShape) ?? "X";
  // About 8 shapes a second, stepping through the words.
  const step = Math.floor(t * 8);
  const i = Math.min(s.text.length - 1, Math.floor((t / length) * s.text.length));
  return step % 3 === 2 ? "B" : letterShape(s.text[i] ?? " ");
}

/**
 * How much of the line has been said, 0 to 1, for lighting up the words. With
 * a recording it follows the voiced frames, so pauses don't run ahead.
 */
export function progressAt(s: Speech, now: number): number {
  const { t, length } = clock(s, now);
  if (t <= 0) return 0;
  if (t >= length) return 1;
  if (s.audio && s.shapes) {
    const upto = Math.floor(t * s.fps);
    let voiced = 0;
    let total = 0;
    for (let i = 0; i < s.shapes.length; i++) {
      if (s.shapes[i] === "X") continue;
      total++;
      if (i <= upto) voiced++;
    }
    return total ? voiced / total : t / length;
  }
  return t / length;
}

/** Progress (0 to 1) of this exact line while it is being said, else null. Updates every frame. */
export function useLineProgress(character: string | null, text: string): number | null {
  const s = useSpeech();
  const live = !!s && !!character && s.character === character && s.text === text;
  const [p, setP] = useState(0);
  useEffect(() => {
    if (!live || !s) return;
    let raf = 0;
    const tick = () => {
      setP(progressAt(s, performance.now()));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [live, s]);
  return live ? p : null;
}

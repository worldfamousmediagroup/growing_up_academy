/**
 * Recorded character voices (docs/VOICES.md).
 *
 * Every Crew line that has a recording lives at
 * `public/voices/<character>/<id>.mp3`, where the id comes from the speaker
 * and the exact words (`clipId`). `public/voices/manifest.json` lists the
 * recordings that exist. A line with no recording (new or edited wording)
 * falls back to the device's own voice, so nothing ever goes silent.
 *
 * Recordings are made on the build side only (scripts/voices/). The website
 * never sends any text to a voice service.
 */

export const VOICED_CHARACTERS = ["ms-grace", "jordan", "maya", "cameron", "sofia", "elijah", "narrator"] as const;

/** The storyteller who reads every word that no character says: story text, titles, questions and answers. */
export const NARRATOR = "narrator";

/**
 * What the narrator reads for a book activity, in order: the title and question,
 * then each choice. scripts/voices/generate_voices.py records the same lines,
 * plus the answers' feedback.
 */
export function activityLines(quiz: { title: string; prompt: string; config: unknown }): string[] {
  const c = (quiz.config ?? {}) as Record<string, unknown>;
  const lines = [`${quiz.title}. ${quiz.prompt}`];
  const list = (v: unknown) => (Array.isArray(v) ? v : []);
  for (const o of list(c.options)) if (o && typeof o === "object" && typeof (o as { label?: unknown }).label === "string") lines.push((o as { label: string }).label);
  for (const f of list(c.finds)) if (f && typeof f === "object" && typeof (f as { text?: unknown }).text === "string") lines.push((f as { text: string }).text);
  for (const st of list(c.steps)) if (typeof st === "string") lines.push(st);
  return lines;
}

export type VoiceManifest = {
  /** Who voices each character right now, shown on the staff page and in docs. */
  cast: Record<string, { source: string; status: "stand-in" | "approved"; license: string }>;
  /** "<character>/<id>" for every recording that exists. */
  clips: string[];
};

/** The words as they are recorded: no quote marks, single spaces. */
export function normalizeLine(text: string): string {
  return text.replace(/["\u201c\u201d]/g, "").replace(/\s+/g, " ").trim();
}

/**
 * A short, stable id for one character saying one line: FNV-1a (32-bit) over
 * the UTF-8 bytes of "<character>|<words>". scripts/voices/generate_voices.py
 * computes the same id.
 */
export function clipId(character: string, text: string): string {
  const bytes = new TextEncoder().encode(`${character}|${normalizeLine(text)}`);
  let h = 0x811c9dc5;
  for (const b of bytes) {
    h ^= b;
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

export function clipPath(character: string, text: string): string {
  return `${character}/${clipId(character, text)}`;
}

let manifestPromise: Promise<Set<string>> | null = null;

/** Loads the list of recordings once per page. An error just means "no recordings". */
export function loadVoiceClips(): Promise<Set<string>> {
  if (typeof window === "undefined") return Promise.resolve(new Set());
  manifestPromise ??= fetch("/voices/manifest.json")
    .then((r) => (r.ok ? (r.json() as Promise<VoiceManifest>) : { cast: {}, clips: [] }))
    .then((m) => new Set(Array.isArray(m.clips) ? m.clips : []))
    .catch(() => new Set<string>());
  return manifestPromise;
}

/** The recording's address, or null when this line has no recording. */
export function clipUrl(clips: Set<string>, character: string | null | undefined, text: string): string | null {
  if (!character) return null;
  const key = clipPath(character, text);
  return clips.has(key) ? `/voices/${key}.mp3` : null;
}

let playing: HTMLAudioElement | null = null;

/** Stops any recorded line that is playing (the device voice is stopped separately). */
export function stopVoiceClip() {
  if (!playing) return;
  playing.onended = null;
  playing.onerror = null;
  playing.pause();
  playing = null;
}

/**
 * Plays one recording. `onEnd` runs when it finishes; `onFail` runs instead
 * if it can't play (for example, offline), so the caller can use the device voice.
 * Returns the playing audio, so a 3D character can move its mouth in time with it.
 */
export function playVoiceClip(url: string, rate: number, onEnd: () => void, onFail: () => void): HTMLAudioElement {
  stopVoiceClip();
  const audio = new Audio(url);
  audio.playbackRate = rate;
  audio.onended = () => {
    if (playing === audio) playing = null;
    onEnd();
  };
  audio.onerror = () => {
    if (playing === audio) playing = null;
    onFail();
  };
  playing = audio;
  audio.play().catch(() => {
    if (playing !== audio) return;
    playing = null;
    onFail();
  });
  return audio;
}

export type MouthShapes = { fps: number; clips: Record<string, { shapes: string }> };

let mouthsPromise: Promise<MouthShapes> | null = null;

/**
 * Mouth shapes for every recording (public/voices/mouths.json, made by
 * scripts/voices/mouth_shapes.py): one letter per frame, X closed, B slightly
 * open, C open, D wide, E rounded. Loaded once; an error means "no shapes".
 */
export function loadMouthShapes(): Promise<MouthShapes> {
  if (typeof window === "undefined") return Promise.resolve({ fps: 30, clips: {} });
  mouthsPromise ??= fetch("/voices/mouths.json")
    .then((r) => (r.ok ? (r.json() as Promise<MouthShapes>) : { fps: 30, clips: {} }))
    .catch(() => ({ fps: 30, clips: {} }));
  return mouthsPromise;
}

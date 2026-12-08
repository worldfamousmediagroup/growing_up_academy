/**
 * List prices used for estimates before a job runs. Estimates only: the real
 * cost is recorded from the provider's bill. Read on 2026-12-08 from
 * https://docs.dev.runwayml.com/guides/pricing/ ($0.01 per credit) and
 * https://elevenlabs.io/pricing/api. Recheck before each production phase.
 */

/** Cents per second of generated video, without and with generated audio. */
export const VIDEO_ENGINES = {
  kling3_standard: { label: "Kling 3.0 Standard (drafts, Shorts)", silent: 9, audio: 13 },
  kling3_pro: { label: "Kling 3.0 Pro (default for character shots)", silent: 12, audio: 17 },
  gen4_5: { label: "Runway Gen-4.5 (camera moves, establishing shots)", silent: 12, audio: 12 },
  act_two: { label: "Runway Act-Two (performance and lip sync)", silent: 5, audio: 5 },
  veo3_1_fast: { label: "Google Veo 3.1 Fast", silent: 10, audio: 15 },
  veo3_1: { label: "Google Veo 3.1 (hero shots)", silent: 20, audio: 40 },
  seedance2_5_720p: { label: "Seedance 2.5, 720p", silent: 30, audio: 30 },
  seedance2_5_1080p: { label: "Seedance 2.5, 1080p (hero shots)", silent: 68, audio: 68 },
} as const;

export type VideoEngine = keyof typeof VIDEO_ENGINES;

export const isVideoEngine = (e: string): e is VideoEngine => Object.hasOwn(VIDEO_ENGINES, e);

/** Estimated cents for `seconds` of finished video, generated `takes` times on average. */
export function estimateVideoCents(engine: VideoEngine, seconds: number, takes = 4, audio = false) {
  if (!(seconds > 0) || !(takes > 0)) return 0;
  const rate = audio ? VIDEO_ENGINES[engine].audio : VIDEO_ENGINES[engine].silent;
  return Math.ceil(rate * seconds * takes);
}

/** ElevenLabs v3 / Multilingual v2: $0.08 per 1,000 characters. */
export function estimateVoiceCents(characters: number, takes = 1) {
  if (!(characters > 0)) return 0;
  return Math.ceil((characters / 1000) * 8 * takes);
}

/** Claude Opus 5.5: $4 per million input tokens, $20 per million output tokens. */
export const DIRECTOR_MODEL = "claude-opus-5-5";
export function claudeCents(inputTokens: number, outputTokens: number) {
  return Math.ceil((inputTokens * 4 + outputTokens * 20) / 10_000);
}

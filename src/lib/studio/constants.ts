/** Animation Studio shared constants. Safe for client and server. */

/**
 * Jay paused the Animation Studio on 2026-12-17 ("let's get rid of the animation
 * studio for now"). While true, the Studio is hidden from the admin menu and every
 * /admin/studio page answers "not found" for everyone, owner included. All code,
 * docs and Studio data are kept. Set to false to bring it back.
 */
export const STUDIO_PAUSED = true;

export const EPISODE_STATUSES = [
  ["concept", "Concept"],
  ["script_development", "Script Development"],
  ["storyboarding", "Storyboarding"],
  ["voice_production", "Voice Production"],
  ["animation", "Animation"],
  ["editing", "Editing"],
  ["rendering", "Rendering"],
  ["educational_review", "Educational Review"],
  ["final_approval", "Final Approval"],
  ["ready_to_publish", "Ready to Publish"],
  ["published", "Published"],
] as const;

export type EpisodeStatus = (typeof EPISODE_STATUSES)[number][0];

export const statusLabel = (s: string) => EPISODE_STATUSES.find(([k]) => k === s)?.[1] ?? s;

export const EPISODE_KINDS = [
  ["episode", "Episode"],
  ["special", "Special"],
  ["mini_series", "Educational mini-series"],
  ["character", "Character-focused"],
  ["holiday", "Holiday special"],
  ["promo", "Promotional"],
  ["short", "Short-form"],
  ["test", "Cinematic test"],
] as const;

export const ASSET_CATEGORIES = [
  ["character_model", "Character model"],
  ["character_reference", "Character reference image"],
  ["character_voice", "Character voice"],
  ["animation", "Animation clip"],
  ["expression", "Facial expression"],
  ["clothing", "Clothing"],
  ["accessory", "Accessory"],
  ["environment", "Environment"],
  ["building", "Building"],
  ["furniture", "Furniture"],
  ["prop", "Prop"],
  ["lighting_preset", "Lighting preset"],
  ["camera_preset", "Camera preset"],
  ["music", "Music"],
  ["sound_effect", "Sound effect"],
  ["storyboard", "Storyboard"],
  ["script", "Script"],
  ["generated_scene", "Generated scene"],
  ["episode", "Completed episode"],
  ["thumbnail", "Thumbnail"],
  ["marketing", "Marketing material"],
  ["visual_reference", "Visual reference"],
  ["other", "Other"],
] as const;

export const categoryLabel = (c: string) => ASSET_CATEGORIES.find(([k]) => k === c)?.[1] ?? c;

export const COST_CATEGORIES = ["script", "image", "video", "voice", "music", "sound", "render", "storage", "bandwidth", "subscription", "other"] as const;
export type CostCategory = (typeof COST_CATEGORIES)[number];

/** Dollars from cents, e.g. 1234 -> "$12.34". */
export const dollars = (cents: number | null | undefined) =>
  cents == null ? "No limit" : `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

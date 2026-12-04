import { z } from "zod";
import { QUALITY_LEVELS } from "../engine/graphics";

/**
 * Comfort settings for Academy World. They start from the child's learning
 * profile (set by the grown-up) and can be changed in the world's settings for
 * this device. Every setting is free on every plan. Phase Two saves them to the
 * child's account (world_preferences) and lets parents lock them.
 */

export const CAMERA_DISTANCES = ["near", "middle", "far"] as const;

export const worldComfort = z.object({
  /** No camera sway or swoops; the camera follows without easing. */
  reducedMotion: z.boolean(),
  /** Fewer moving details (no drifting clouds) and softer contrast. */
  calmVisuals: z.boolean(),
  /** Bigger on-screen buttons. */
  largeTargets: z.boolean(),
  /** Camera stays at one fixed angle and never turns. */
  fixedCamera: z.boolean(),
  cameraDistance: z.enum(CAMERA_DISTANCES),
  /** Footprints toward the next thing to do. */
  guidedPath: z.boolean(),
  soundOn: z.boolean(),
  /** Always show the on-screen joystick, even with a keyboard. */
  showJoystick: z.boolean(),
  quality: z.enum(QUALITY_LEVELS).nullable(),
});
export type WorldComfort = z.infer<typeof worldComfort>;

/** The parts of the learning profile the world reads. */
export type ProfileComfort = {
  reduced_motion?: boolean;
  quiet_mode?: boolean;
  simple_backgrounds?: boolean;
  large_buttons?: boolean;
  mute_all?: boolean;
  one_step_at_a_time?: boolean;
  tap_instead_of_drag?: boolean;
  simplified_layout?: boolean;
};

export function comfortFromProfile(p: ProfileComfort): WorldComfort {
  const calm = !!(p.quiet_mode || p.simple_backgrounds);
  return {
    reducedMotion: !!p.reduced_motion,
    calmVisuals: calm,
    largeTargets: !!(p.large_buttons || p.simplified_layout),
    // Children who tap instead of drag, or need calm, get a camera they never have to steer.
    fixedCamera: !!(p.tap_instead_of_drag || p.reduced_motion),
    cameraDistance: "middle",
    guidedPath: !!(p.one_step_at_a_time || p.simplified_layout),
    soundOn: !p.mute_all,
    showJoystick: false,
    quality: null,
  };
}

const STORAGE_KEY = "gua-world-comfort";

/** This device's changes on top of the profile. Bad or old data is ignored. */
export function mergeSaved(base: WorldComfort, saved: unknown): WorldComfort {
  const parsed = worldComfort.partial().safeParse(saved);
  return parsed.success ? { ...base, ...parsed.data } : base;
}

export function loadComfort(base: WorldComfort): WorldComfort {
  try {
    return mergeSaved(base, JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}"));
  } catch {
    return base;
  }
}

export function saveComfort(c: WorldComfort): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(c));
  } catch {
    /* private mode: settings last for this visit */
  }
}

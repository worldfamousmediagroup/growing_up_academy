import { z } from "zod";

/**
 * The adaptive learning engine's settings for one child. They describe how a
 * child likes to learn, never why: there is no diagnosis or condition field.
 * Every page in the student area reads them; all of them are free on every plan.
 */

export const INSTRUCTION_LEVELS = ["simplified", "standard", "detailed"] as const;
export const TEXT_SIZES = ["standard", "large", "larger", "largest"] as const;
export const SPACINGS = ["standard", "wide", "wider"] as const;
export const LESSON_LENGTHS = ["short", "standard", "long"] as const;
export const SUPPORT_LEVELS = ["guided", "supported", "independent"] as const;
export const DASHBOARD_SECTIONS = ["goals", "routines", "stories", "talk", "challenges", "trophies", "calm", "settings"] as const;
export const CHILD_CHANGEABLE = ["text_size", "read_aloud", "reduced_motion", "high_contrast"] as const;
export const COMMUNICATION = ["picture", "symbol", "text", "spoken", "touch", "sign", "device"] as const;
export const PRESETS = ["calm_quiet", "big_clear", "read_to_me", "one_step", "tap_no_timers"] as const;

export type SupportLevel = (typeof SUPPORT_LEVELS)[number];
export type Preset = (typeof PRESETS)[number];

const bool = z.boolean();
const percent = z.number().int().min(0).max(100);

export const learningProfile = z.object({
  preset: z.enum(PRESETS).nullable(),
  instruction_level: z.enum(INSTRUCTION_LEVELS),
  one_step_at_a_time: bool,
  picture_instructions: bool,
  reading_level: z.number().int().min(1).max(5).nullable(),
  lesson_length: z.enum(LESSON_LENGTHS),
  extra_practice: bool,
  text_size: z.enum(TEXT_SIZES),
  dyslexia_font: bool,
  spacing: z.enum(SPACINGS),
  high_contrast: bool,
  simplified_layout: bool,
  large_buttons: bool,
  symbols_with_words: bool,
  read_aloud: bool,
  narration_rate: z.number().min(0.5).max(1.5),
  captions: bool,
  sound_effects: percent,
  music: percent,
  mute_all: bool,
  reduced_motion: bool,
  quiet_mode: bool,
  simple_backgrounds: bool,
  celebrations: bool,
  break_reminder_minutes: z.number().int().min(5).max(60).nullable(),
  tap_instead_of_drag: bool,
  no_timers: bool,
  extra_time: bool,
  simplified_dashboard: bool,
  hidden_sections: z.array(z.enum(DASHBOARD_SECTIONS)),
  child_can_change: z.array(z.enum(CHILD_CHANGEABLE)),
  communication: z.array(z.enum(COMMUNICATION)),
});
export type LearningProfile = z.infer<typeof learningProfile>;

/** Matches the database defaults: today's look and behaviour, unchanged. */
export const DEFAULT_PROFILE: LearningProfile = {
  preset: null,
  instruction_level: "standard",
  one_step_at_a_time: false,
  picture_instructions: false,
  reading_level: null,
  lesson_length: "standard",
  extra_practice: false,
  text_size: "standard",
  dyslexia_font: false,
  spacing: "standard",
  high_contrast: false,
  simplified_layout: false,
  large_buttons: false,
  symbols_with_words: false,
  read_aloud: true,
  narration_rate: 1,
  captions: true,
  sound_effects: 70,
  music: 0,
  mute_all: false,
  reduced_motion: false,
  quiet_mode: false,
  simple_backgrounds: false,
  celebrations: true,
  break_reminder_minutes: null,
  tap_instead_of_drag: false,
  no_timers: false,
  extra_time: false,
  simplified_dashboard: false,
  hidden_sections: [],
  child_can_change: ["text_size"],
  communication: [],
};

/** Presets are named by what they do, never by a condition. Each is a starting point the parent can adjust. */
export const PRESET_INFO: Record<Preset, { name: string; description: string; settings: Partial<LearningProfile> }> = {
  calm_quiet: {
    name: "Calm and quiet",
    description: "No music, soft sounds, still pictures, plain backgrounds and quiet celebrations.",
    settings: { reduced_motion: true, quiet_mode: true, music: 0, sound_effects: 20, simple_backgrounds: true, celebrations: false },
  },
  big_clear: {
    name: "Big and clear",
    description: "Larger text and buttons, more space between lines, strong contrast and a simpler layout.",
    settings: { text_size: "larger", spacing: "wide", large_buttons: true, high_contrast: true, simplified_layout: true },
  },
  read_to_me: {
    name: "Read it to me",
    description: "Lessons and stories are read aloud with captions, at a gentle speed.",
    settings: { read_aloud: true, captions: true, narration_rate: 0.85, symbols_with_words: true },
  },
  one_step: {
    name: "One step at a time",
    description: "Simpler instructions shown one at a time, with extra practice and a simple home screen.",
    settings: { instruction_level: "simplified", one_step_at_a_time: true, extra_practice: true, lesson_length: "short", simplified_dashboard: true },
  },
  tap_no_timers: {
    name: "Tap only, no timers",
    description: "Tap instead of drag, no timers, and extra time for every answer.",
    settings: { tap_instead_of_drag: true, no_timers: true, extra_time: true, large_buttons: true },
  },
};

/** A stored row (or nothing) as a complete, valid profile. Unknown or broken values fall back to defaults. */
export function readProfile(row: unknown): LearningProfile {
  if (!row || typeof row !== "object") return { ...DEFAULT_PROFILE };
  const merged: Record<string, unknown> = { ...DEFAULT_PROFILE };
  for (const key of Object.keys(DEFAULT_PROFILE) as (keyof LearningProfile)[]) {
    const value = (row as Record<string, unknown>)[key];
    if (value === undefined) continue;
    const field = learningProfile.shape[key].safeParse(key === "narration_rate" ? Number(value) : value);
    if (field.success) merged[key] = field.data;
  }
  return merged as LearningProfile;
}

export function applyPreset(profile: LearningProfile, preset: Preset): LearningProfile {
  return { ...profile, ...PRESET_INFO[preset].settings, preset };
}

const checked = (form: FormData, key: string) => form.get(key) === "on";
const pick = <T extends readonly string[]>(options: T, value: FormDataEntryValue | null, fallback: T[number]): T[number] =>
  options.includes(String(value)) ? (String(value) as T[number]) : fallback;
const many = <T extends readonly string[]>(options: T, values: FormDataEntryValue[]): T[number][] =>
  [...new Set(values.map(String))].filter((v): v is T[number] => options.includes(v));
const clampInt = (value: FormDataEntryValue | null, min: number, max: number, fallback: number) => {
  const n = Math.round(Number(value));
  return Number.isFinite(n) && String(value ?? "") !== "" ? Math.min(max, Math.max(min, n)) : fallback;
};

/** Reads the parent's settings form. Anything missing or out of range becomes a safe value. */
export function profileFromForm(form: FormData): LearningProfile {
  const reading = String(form.get("reading_level") ?? "");
  const reminder = String(form.get("break_reminder_minutes") ?? "");
  const rate = Number(form.get("narration_rate"));
  const preset = String(form.get("preset") ?? "");
  const profile: LearningProfile = {
    preset: (PRESETS as readonly string[]).includes(preset) ? (preset as Preset) : null,
    instruction_level: pick(INSTRUCTION_LEVELS, form.get("instruction_level"), "standard"),
    one_step_at_a_time: checked(form, "one_step_at_a_time"),
    picture_instructions: checked(form, "picture_instructions"),
    reading_level: reading === "" ? null : clampInt(reading, 1, 5, 3),
    lesson_length: pick(LESSON_LENGTHS, form.get("lesson_length"), "standard"),
    extra_practice: checked(form, "extra_practice"),
    text_size: pick(TEXT_SIZES, form.get("text_size"), "standard"),
    dyslexia_font: checked(form, "dyslexia_font"),
    spacing: pick(SPACINGS, form.get("spacing"), "standard"),
    high_contrast: checked(form, "high_contrast"),
    simplified_layout: checked(form, "simplified_layout"),
    large_buttons: checked(form, "large_buttons"),
    symbols_with_words: checked(form, "symbols_with_words"),
    read_aloud: checked(form, "read_aloud"),
    narration_rate: Number.isFinite(rate) ? Math.min(1.5, Math.max(0.5, Math.round(rate * 20) / 20)) : 1,
    captions: checked(form, "captions"),
    sound_effects: clampInt(form.get("sound_effects"), 0, 100, 70),
    music: clampInt(form.get("music"), 0, 100, 0),
    mute_all: checked(form, "mute_all"),
    reduced_motion: checked(form, "reduced_motion"),
    quiet_mode: checked(form, "quiet_mode"),
    simple_backgrounds: checked(form, "simple_backgrounds"),
    celebrations: checked(form, "celebrations"),
    break_reminder_minutes: reminder === "" ? null : clampInt(reminder, 5, 60, 15),
    tap_instead_of_drag: checked(form, "tap_instead_of_drag"),
    no_timers: checked(form, "no_timers"),
    extra_time: checked(form, "extra_time"),
    simplified_dashboard: checked(form, "simplified_dashboard"),
    hidden_sections: many(DASHBOARD_SECTIONS, form.getAll("hidden_sections")),
    child_can_change: many(CHILD_CHANGEABLE, form.getAll("child_can_change")),
    communication: many(COMMUNICATION, form.getAll("communication")),
  };
  return learningProfile.parse(profile);
}

/**
 * The page attributes that the shared styles respond to. Setting them on the
 * student area's root changes every page at once.
 */
export function profileAttributes(p: LearningProfile): Record<string, string> {
  const attrs: Record<string, string> = {};
  if (p.text_size !== "standard") attrs["data-text-size"] = p.text_size;
  if (p.spacing !== "standard") attrs["data-spacing"] = p.spacing;
  if (p.dyslexia_font) attrs["data-font"] = "readable";
  if (p.high_contrast) attrs["data-contrast"] = "high";
  if (p.reduced_motion) attrs["data-motion"] = "reduced";
  if (p.simple_backgrounds || p.simplified_layout) attrs["data-backgrounds"] = "simple";
  if (p.large_buttons) attrs["data-targets"] = "large";
  if (!p.celebrations) attrs["data-celebrations"] = "off";
  if (p.mute_all) attrs["data-sound"] = "off";
  return attrs;
}

/** Which version of a lesson to show: the variant the profile asks for, if one exists, else the standard one. */
export function chooseLessonBody<T>(standard: T, variants: { level: string; body: T }[], level: LearningProfile["instruction_level"]): { body: T; level: LearningProfile["instruction_level"] } {
  if (level === "standard") return { body: standard, level };
  const match = variants.find((v) => v.level === level);
  return match ? { body: match.body, level } : { body: standard, level: "standard" };
}

/** Guided learning shows lessons one step at a time even when the global setting is off. */
export function stepByStep(p: LearningProfile, support: SupportLevel | undefined): boolean {
  return p.one_step_at_a_time || support === "guided";
}

export const SUPPORT_INFO: Record<SupportLevel, { name: string; description: string }> = {
  guided: { name: "Guided", description: "Smaller steps, more examples and repetition, a grown-up nearby if wanted." },
  supported: { name: "Supported", description: "Some reminders and demonstrations when needed." },
  independent: { name: "Independent", description: "Fewer prompts; your child leads." },
};

/** How a challenge was done, chosen by the grown-up on approval. Every way earns the same badge. */
export const HOW_DONE = ["independently", "visual_support", "verbal_support", "assistive_technology", "caregiver_help", "other_support"] as const;
export type HowDone = (typeof HOW_DONE)[number];
export const HOW_DONE_LABEL: Record<HowDone, string> = {
  independently: "On their own",
  visual_support: "With pictures or visual support",
  verbal_support: "With spoken reminders",
  assistive_technology: "With assistive technology",
  caregiver_help: "With help from a grown-up",
  other_support: "With other support",
};
export function readHowDone(values: FormDataEntryValue[]): HowDone[] {
  return HOW_DONE.filter((h) => values.includes(h));
}

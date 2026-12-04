import { type LearningProfile, TEXT_SIZES } from "@/lib/learning-profile";

/**
 * Carries My Growth Journey answers into the Every Ability learning profile and
 * goals, so a parent does not answer the same questions twice.
 *
 * Onboarding answers only ever turn helpful settings ON. A setting the parent
 * already chose in Learning settings is never switched off or lowered here.
 */

export type OnboardingAnswers = {
  comfort: string[];
  communication: string[];
  environment: string[];
};

/** Onboarding communication answers mapped to the learning profile's values. */
const COMMUNICATION_MAP: Record<string, LearningProfile["communication"][number]> = {
  "spoken-language": "spoken",
  "written-language": "text",
  pictures: "picture",
  "visual-symbols": "symbol",
  "sign-language": "sign",
  "aac-communication-device": "device",
};

const BREAK_MINUTES = 10;
const QUIET_SOUND_EFFECTS = 30;
const BACKGROUND_MUSIC = 30;

const largerText = (current: LearningProfile["text_size"]) =>
  TEXT_SIZES.indexOf(current) >= TEXT_SIZES.indexOf("large") ? current : "large";

/**
 * Returns the profile with onboarding answers applied, plus the names of the
 * fields that changed. An empty list means nothing needs saving.
 */
export function profileFromOnboarding(current: LearningProfile, answers: OnboardingAnswers): { profile: LearningProfile; changed: (keyof LearningProfile)[] } {
  const comfort = new Set(answers.comfort);
  const environment = new Set(answers.environment);
  const wants = (...keys: string[]) => keys.some((k) => comfort.has(k) || environment.has(k));
  const next: LearningProfile = { ...current, hidden_sections: [...current.hidden_sections], child_can_change: [...current.child_can_change], communication: [...current.communication] };
  const on = (key: { [K in keyof LearningProfile]: LearningProfile[K] extends boolean ? K : never }[keyof LearningProfile]) => {
    next[key] = true as never;
  };

  if (wants("visual-instructions")) { on("picture_instructions"); on("symbols_with_words"); }
  if (wants("alternative-communication")) on("symbols_with_words");
  if (wants("read-aloud")) { on("read_aloud"); on("captions"); }
  if (wants("shorter-lessons") && next.lesson_length === "standard") next.lesson_length = "short";
  if (wants("simplified-instructions", "short-instructions")) next.instruction_level = "simplified";
  else if (wants("detailed-explanations") && next.instruction_level === "standard") next.instruction_level = "detailed";
  if (wants("step-by-step")) on("one_step_at_a_time");
  if (wants("extra-practice", "repeated-examples")) on("extra_practice");
  if (wants("reduced-animation", "minimal-animation")) on("reduced_motion");
  const quiet = wants("reduced-sounds", "quiet-environments");
  if (quiet) {
    on("quiet_mode");
    next.music = 0;
    next.sound_effects = Math.min(next.sound_effects, QUIET_SOUND_EFFECTS);
  } else if (wants("background-music") && next.music === 0 && !next.quiet_mode && !next.mute_all) {
    next.music = BACKGROUND_MUSIC;
  }
  if (wants("no-timers")) on("no_timers");
  if (wants("larger-text")) next.text_size = largerText(next.text_size);
  if (wants("larger-buttons")) on("large_buttons");
  if (wants("high-contrast")) on("high_contrast");
  if (wants("simplified-visual-layouts")) { on("simplified_layout"); on("simple_backgrounds"); }
  if (wants("frequent-breaks") && next.break_reminder_minutes === null) next.break_reminder_minutes = BREAK_MINUTES;
  if (wants("extra-response-time")) on("extra_time");
  if (wants("keyboard-navigation", "assistive-technology")) on("tap_instead_of_drag");

  for (const answer of answers.communication) {
    const value = COMMUNICATION_MAP[answer];
    if (value && !next.communication.includes(value)) next.communication.push(value);
  }

  const changed = (Object.keys(next) as (keyof LearningProfile)[]).filter(
    (key) => JSON.stringify(next[key]) !== JSON.stringify(current[key]),
  );
  return { profile: next, changed };
}

export type GoalOption = { value: string; label: string; child_name?: string };
export type ExistingGoal = { id: string; title: string; source: string; status: string };

/**
 * Works out which goals to write. Active goals that came from an earlier
 * onboarding are replaced; goals the parent typed and achieved goals stay.
 * A goal whose title the child already has is not added twice.
 */
export function goalsFromOnboarding(chosen: string[], options: GoalOption[], existing: ExistingGoal[]) {
  const replace = existing.filter((g) => g.source === "onboarding" && g.status === "active").map((g) => g.id);
  const kept = new Set(existing.filter((g) => !replace.includes(g.id)).map((g) => g.title.trim().toLowerCase()));
  const byValue = new Map(options.map((o) => [o.value, o]));
  const add: { title: string; rank: number }[] = [];
  chosen.forEach((value, i) => {
    const option = byValue.get(value);
    if (!option) return;
    const title = (option.child_name || option.label).trim();
    if (title.length < 3 || kept.has(title.toLowerCase())) return;
    kept.add(title.toLowerCase());
    add.push({ title, rank: i + 1 });
  });
  return { replace, add };
}

/**
 * Plan adaptation from what the child actually does. Rules only: a pattern of
 * "too hard" or "too easy" taps, or a finished first week, becomes a suggestion
 * with its reasons. The parent decides; nothing changes on its own.
 */
import type { Item } from "./engine";

export type Feeling = "too_easy" | "just_right" | "too_hard";
export const FEELINGS: { value: Feeling; label: string; emoji: string }[] = [
  { value: "too_easy", label: "Too easy", emoji: "😎" },
  { value: "just_right", label: "Just right", emoji: "🙂" },
  { value: "too_hard", label: "Too hard", emoji: "😅" },
];

export type Difficulty = "easier" | "matched" | "challenging";
export type Suggestion = { kind: "easier" | "harder" | "next"; reasons: string[] };

/** How many recent taps the rules look at, and how old they may be. */
export const RECENT_TAPS = 5;
export const RECENT_DAYS = 14;

export function suggestAdaptations(input: {
  nickname: string;
  difficulty: Difficulty;
  feelings: { feeling: Feeling; at: string }[];
  weekOneTotal: number;
  weekOneDone: number;
  now?: Date;
}): Suggestion[] {
  const now = input.now ?? new Date();
  const since = now.getTime() - RECENT_DAYS * 86400000;
  const recent = input.feelings
    .filter((f) => new Date(f.at).getTime() >= since)
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, RECENT_TAPS);
  const hard = recent.filter((f) => f.feeling === "too_hard").length;
  const easy = recent.filter((f) => f.feeling === "too_easy").length;
  const out: Suggestion[] = [];
  if (hard >= 2 && hard > easy && input.difficulty !== "easier") {
    out.push({ kind: "easier", reasons: [`${input.nickname} said ${hard} of the last ${recent.length} lessons felt too hard.`, "Easier versions keep learning fun while the skill grows."] });
  } else if (easy >= 3 && hard === 0 && input.difficulty !== "challenging") {
    out.push({ kind: "harder", reasons: [`${input.nickname} said ${easy} of the last ${recent.length} lessons felt too easy.`, "A little more challenge keeps things interesting."] });
  }
  if (input.weekOneTotal > 0 && input.weekOneDone >= input.weekOneTotal) {
    out.push({ kind: "next", reasons: [`${input.nickname} finished everything planned for the first week.`, "A fresh plan can move on to what's next, built from your current goals."] });
  }
  return out;
}

/** One step easier or harder, never further. */
export function stepDifficulty(current: Difficulty, kind: Suggestion["kind"]): Difficulty {
  if (kind === "easier") return current === "challenging" ? "matched" : "easier";
  if (kind === "harder") return current === "easier" ? "matched" : "challenging";
  return current;
}

/**
 * Engagement by objective for the recommender: finished lessons, books and
 * approved challenges count, except lessons the child said were too hard.
 */
export function engagedObjectives(items: Item[], completed: string[], tooHardLessons: string[] = []): Record<string, number> {
  const done = new Set(completed);
  const skip = new Set(tooHardLessons.map((id) => `lesson:${id}`));
  const out: Record<string, number> = {};
  for (const item of items) {
    if (!done.has(item.key) || skip.has(item.key)) continue;
    for (const o of item.objectives) out[o] = (out[o] ?? 0) + 1;
  }
  return out;
}

import { z } from "zod";

/**
 * Visual routines and First–Then boards (Every Ability, Phase Two).
 * A routine is an ordered list of picture steps a grown-up builds for one
 * child. A First–Then board is exactly two steps. Both are household data.
 */

export const routineStep = z.object({
  icon: z.string().trim().min(1).max(16),
  label: z.string().trim().min(1, "Every step needs a few words.").max(60),
  note: z.string().trim().max(140).optional(),
});
export type RoutineStep = z.infer<typeof routineStep>;

export const ROUTINE_KINDS = ["routine", "first_then"] as const;
export type RoutineKind = (typeof ROUTINE_KINDS)[number];

export const routineInput = z
  .object({
    kind: z.enum(ROUTINE_KINDS),
    title: z.string().trim().min(1, "Give it a name.").max(60),
    steps: z.array(routineStep).min(1, "Add at least one step.").max(12, "Up to 12 steps."),
    read_aloud: z.boolean(),
    minutes_per_step: z.number().int().min(1).max(60).nullable(),
    template: z.string().regex(/^[a-z0-9-]{1,40}$/).nullable(),
  })
  .refine((r) => r.kind !== "first_then" || r.steps.length === 2, { message: "A First–Then board has a First and a Then.", path: ["steps"] });
export type RoutineInput = z.infer<typeof routineInput>;

/** Picture cards a grown-up can choose from. Emoji stand in until the licensed symbol set is approved. */
export const PICTURES: { icon: string; label: string }[] = [
  { icon: "⏰", label: "Wake up" }, { icon: "🚽", label: "Bathroom" }, { icon: "🧼", label: "Wash hands" }, { icon: "🚿", label: "Shower" },
  { icon: "🛁", label: "Bath" }, { icon: "🪥", label: "Brush teeth" }, { icon: "💧", label: "Wash face" }, { icon: "🪮", label: "Brush hair" },
  { icon: "👕", label: "Get dressed" }, { icon: "🧦", label: "Socks" }, { icon: "👟", label: "Shoes" }, { icon: "🧥", label: "Coat" },
  { icon: "🥣", label: "Breakfast" }, { icon: "🍽️", label: "Dinner" }, { icon: "🥪", label: "Lunch" }, { icon: "🥤", label: "Drink" },
  { icon: "💊", label: "Medicine with a grown-up" }, { icon: "🎒", label: "Pack bag" }, { icon: "🚌", label: "Bus" }, { icon: "🚗", label: "Car" },
  { icon: "🏫", label: "School" }, { icon: "📚", label: "Homework" }, { icon: "📖", label: "Story" }, { icon: "🛏️", label: "Make bed" },
  { icon: "🧸", label: "Tidy toys" }, { icon: "🧺", label: "Laundry" }, { icon: "🐶", label: "Feed pet" }, { icon: "🪴", label: "Water plant" },
  { icon: "👕", label: "Pajamas" }, { icon: "😴", label: "Sleep" }, { icon: "🌿", label: "Calm time" }, { icon: "🎮", label: "Game time" },
  { icon: "📺", label: "Show" }, { icon: "🛝", label: "Playground" }, { icon: "🎨", label: "Drawing" }, { icon: "🧩", label: "Puzzle" },
  { icon: "🎵", label: "Music" }, { icon: "⚽", label: "Ball game" }, { icon: "🍎", label: "Snack" }, { icon: "🫂", label: "Hug if wanted" },
  { icon: "⭐", label: "Choose an activity" }, { icon: "🏠", label: "Home" },
];

export type RoutineTemplate = { slug: string; kind: RoutineKind; title: string; steps: RoutineStep[] };

/** Starting points from the brief. A grown-up can change, reorder or remove any step. */
export const TEMPLATES: RoutineTemplate[] = [
  {
    slug: "morning", kind: "routine", title: "Morning routine",
    steps: [
      { icon: "⏰", label: "Wake up" }, { icon: "🪥", label: "Brush teeth" }, { icon: "💧", label: "Wash face" },
      { icon: "👕", label: "Get dressed" }, { icon: "🥣", label: "Eat breakfast" }, { icon: "🎒", label: "Get my things ready" },
    ],
  },
  {
    slug: "evening", kind: "routine", title: "Evening routine",
    steps: [
      { icon: "🧸", label: "Put my things away" }, { icon: "🍽️", label: "Eat dinner" }, { icon: "🎒", label: "Get ready for tomorrow" },
      { icon: "🛁", label: "Wash and brush teeth" }, { icon: "👕", label: "Put on pajamas" }, { icon: "😴", label: "Get ready for bed" },
    ],
  },
  {
    slug: "household", kind: "routine", title: "Helping at home",
    steps: [
      { icon: "🛏️", label: "Make my bed" }, { icon: "🧺", label: "Put clothes away" }, { icon: "🧸", label: "Tidy my things" },
      { icon: "⭐", label: "Do my agreed job" },
    ],
  },
  {
    slug: "first-then", kind: "first_then", title: "First, then",
    steps: [{ icon: "🪥", label: "Brush teeth" }, { icon: "⭐", label: "Choose an activity" }],
  },
];

export function templateBySlug(slug: string) {
  return TEMPLATES.find((t) => t.slug === slug) ?? null;
}

/** Reads the builder form: steps arrive as JSON from the step editor. */
export function routineFromForm(form: FormData): ReturnType<typeof routineInput.safeParse> {
  let steps: unknown = [];
  try {
    steps = JSON.parse(String(form.get("steps") ?? "[]"));
  } catch {
    steps = null;
  }
  const minutes = Number(form.get("minutes_per_step") ?? "");
  return routineInput.safeParse({
    kind: form.get("kind") === "first_then" ? "first_then" : "routine",
    title: String(form.get("title") ?? ""),
    steps,
    read_aloud: form.get("read_aloud") === "on",
    minutes_per_step: Number.isInteger(minutes) && minutes > 0 ? minutes : null,
    template: (() => {
      const t = String(form.get("template") ?? "");
      return /^[a-z0-9-]{1,40}$/.test(t) ? t : null;
    })(),
  });
}

/** Moves one step up or down; out-of-range moves leave the list unchanged. */
export function moveStep<T>(steps: T[], index: number, by: -1 | 1): T[] {
  const to = index + by;
  if (index < 0 || index >= steps.length || to < 0 || to >= steps.length) return steps;
  const next = [...steps];
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

export type ChildRoutine = {
  id: string;
  kind: RoutineKind;
  title: string;
  steps: RoutineStep[];
  read_aloud: boolean;
  minutes_per_step: number | null;
  done: number[];
};

/** Reads child_routines output defensively: a bad row is skipped, never shown half-broken. */
export function readChildRoutines(raw: unknown): ChildRoutine[] {
  if (!Array.isArray(raw)) return [];
  const out: ChildRoutine[] = [];
  for (const r of raw) {
    const steps = z.array(routineStep).safeParse((r as { steps?: unknown })?.steps);
    const row = r as Partial<ChildRoutine>;
    if (!steps.success || typeof row.id !== "string" || typeof row.title !== "string") continue;
    out.push({
      id: row.id,
      kind: row.kind === "first_then" ? "first_then" : "routine",
      title: row.title,
      steps: steps.data,
      read_aloud: row.read_aloud !== false,
      minutes_per_step: typeof row.minutes_per_step === "number" ? row.minutes_per_step : null,
      done: Array.isArray(row.done) ? row.done.filter((n): n is number => Number.isInteger(n)) : [],
    });
  }
  return out;
}

/** Today's date on the device, as YYYY-MM-DD (routines reset at the family's own midnight). */
export function localDay(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Supportive, never judgmental. */
export function progressLine(done: number, total: number): string {
  if (total === 0) return "";
  if (done === 0) return "Ready when you are.";
  if (done >= total) return "All done! Well done.";
  return `${done} of ${total} done. Keep going at your own pace.`;
}

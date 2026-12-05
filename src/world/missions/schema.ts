import { z } from "zod";

/**
 * The educational mission engine (docs/world/EDUCATIONAL_MISSION_ENGINE.md).
 * A mission is a data file of steps, not code. The same file runs in the 3D
 * world and as picture cards in Classic Mode. The database keeps a copy of
 * each version and checks every answer against it (world_mission_versions).
 *
 * Step types built so far: talk, choose, place, sequence, pause, reflect.
 * Later phases add collect, sort, match, budget and shop.
 */

const id = z.string().regex(/^[a-z0-9-]{1,40}$/);
const line = z.string().min(1).max(240);
const choice = z.object({ id, icon: z.string().max(16), text: line, best: z.boolean(), response: line });

const base = { id, animation: z.enum(["wave", "nod"]).optional() };

export const talkStep = z.object({ ...base, type: z.literal("talk"), lines: z.array(line).min(1).max(6) });
export const chooseStep = z
  .object({ ...base, type: z.literal("choose"), prompt: line, choices: z.array(choice).min(2).max(4), hint: line })
  .refine((s) => s.choices.filter((c) => c.best).length === 1, "a choose step needs exactly one best answer");
export const placeStep = z
  .object({
    ...base,
    type: z.literal("place"),
    prompt: line,
    slots: z.array(z.object({ id, label: line })).min(2).max(8),
    items: z.array(z.object({ id, icon: z.string().max(16), label: line, slot: id })).min(2).max(8),
    hint: line,
    explanation: line,
  })
  .refine((s) => s.items.every((i) => s.slots.some((sl) => sl.id === i.slot)), "every item needs a real slot")
  .refine((s) => new Set(s.items.map((i) => i.slot)).size === s.items.length, "one item per slot");
export const sequenceStep = z.object({
  ...base,
  type: z.literal("sequence"),
  prompt: line,
  // Listed in the right order; players shuffle them.
  items: z.array(z.object({ id, icon: z.string().max(16), text: line })).min(2).max(6),
  hint: line,
  explanation: line,
});
export const pauseStep = z.object({ ...base, type: z.literal("pause"), lines: z.array(line).min(1).max(4), button: z.string().min(1).max(60) });
export const reflectStep = z.object({
  ...base,
  type: z.literal("reflect"),
  prompt: line,
  choices: z.array(z.object({ id, icon: z.string().max(16), text: line })).min(2).max(6),
  response: line,
});

export const missionStep = z.union([talkStep, chooseStep, placeStep, sequenceStep, pauseStep, reflectStep]);
export type MissionStep = z.infer<typeof missionStep>;

export const mission = z
  .object({
    slug: id,
    version: z.number().int().positive(),
    title: z.string().min(1).max(80),
    status_note: z.string(),
    program: id,
    storybook: id.optional(),
    scene: z.enum(["courtyard", "restaurant"]),
    characters: z.array(id),
    age_band: z.string(),
    minutes: z.number().int().positive(),
    is_premium: z.boolean(),
    objective: z.string().min(1),
    assessment: z.string().min(1),
    accessibility: z.string().min(1),
    parent_follow_up: z.string().min(1),
    reward: z.object({ stamp: id, title: z.string(), icon: z.string() }),
    follow_up: z.object({ title: z.string(), text: line, badge: id, number: z.number().int().positive() }),
    steps: z.array(missionStep).min(1).max(30),
  })
  .refine((m) => new Set(m.steps.map((s) => s.id)).size === m.steps.length, "step ids must be unique");
export type Mission = z.infer<typeof mission>;

/** What the player sends for a step: never "give me the stamp", only the child's answer. */
export type StepAnswer =
  | { kind: "none" }
  | { kind: "choice"; choice: string }
  | { kind: "placements"; placements: Record<string, string> }
  | { kind: "order"; order: string[] };

/** The answer as stored and checked by the database (same shape as public.world_check_step). */
export function answerJson(a: StepAnswer): Record<string, unknown> | null {
  if (a.kind === "choice") return { choice: a.choice };
  if (a.kind === "placements") return { placements: a.placements };
  if (a.kind === "order") return { order: a.order };
  return null;
}

/**
 * True when the answer completes the step. The database runs the same rules;
 * this copy gives the child instant, kind feedback without waiting on Wi-Fi.
 */
export function checkStep(step: MissionStep, a: StepAnswer): boolean {
  switch (step.type) {
    case "talk":
    case "pause":
      return true;
    case "choose":
      return a.kind === "choice" && step.choices.some((c) => c.best && c.id === a.choice);
    case "reflect":
      return a.kind === "choice" && step.choices.some((c) => c.id === a.choice);
    case "place":
      return (
        a.kind === "placements" &&
        Object.keys(a.placements).length === step.items.length &&
        step.items.every((i) => a.placements[i.id] === i.slot)
      );
    case "sequence":
      return a.kind === "order" && a.order.length === step.items.length && step.items.every((i, n) => a.order[n] === i.id);
  }
}

/** A stable shuffle (same order on every render for the same seed), never already solved. */
export function shuffled<T extends { id: string }>(items: T[], seed: string): T[] {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    const j = Math.abs(h) % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  if (out.length > 1 && out.every((x, i) => x.id === items[i].id)) out.push(out.shift()!);
  return out;
}

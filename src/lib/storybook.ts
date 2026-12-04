import { z } from "zod";

/**
 * Storybook pages and book quizzes are stored as JSON in the database (one
 * approved source, reused by the reader, the companion page and print). These
 * schemas are the contract; anything that does not match is not shown.
 */

export const SCENES = ["title", "gate", "hallway", "classroom", "snack", "library", "sunset", "dining", "restaurant", "home", "playground", "garden"] as const;

const line = z.object({ speaker: z.string().min(1).max(40), text: z.string().min(1).max(400) });

const decision = z.object({
  prompt: z.string().min(1).max(200),
  choices: z
    .array(z.object({ text: z.string().min(1).max(160), best: z.boolean(), response: z.string().min(1).max(300) }))
    .min(2)
    .max(4)
    .refine((choices) => choices.filter((c) => c.best).length === 1, "Exactly one choice is the most considerate"),
  why: z.string().min(1).max(300),
});

export const pageContent = z.object({
  scene: z.enum(SCENES).default("classroom"),
  cast: z.array(z.string().min(1).max(40)).max(8).default([]),
  title: z.string().max(120).optional(),
  narration: z.string().max(600).default(""),
  lines: z.array(line).max(6).default([]),
  tip: z.string().max(200).optional(),
  decision: decision.optional(),
  achievement: z.object({ badge: z.string(), number: z.number().int().min(1).max(10) }).optional(),
});
export type PageContent = z.infer<typeof pageContent>;

export const PAGE_LAYOUTS = ["intro", "story", "challenge"] as const;

export type StoryPage = { number: number; layout: (typeof PAGE_LAYOUTS)[number]; content: PageContent };

/** Pages that do not validate are dropped, so a broken page never breaks the reader. */
export function parsePages(rows: { page_number: number; layout: string; content: unknown }[]): StoryPage[] {
  return rows
    .map((row) => {
      const content = pageContent.safeParse(row.content);
      const layout = (PAGE_LAYOUTS as readonly string[]).includes(row.layout) ? (row.layout as StoryPage["layout"]) : "story";
      return content.success ? { number: row.page_number, layout, content: content.data } : null;
    })
    .filter((p): p is StoryPage => p !== null)
    .sort((a, b) => a.number - b.number);
}

/** Everything a page says, in reading order, for narration and the transcript. */
export function pageScript(page: PageContent, names: Record<string, string>): { speaker: string | null; text: string }[] {
  const parts: { speaker: string | null; text: string }[] = [];
  if (page.title) parts.push({ speaker: null, text: page.title });
  if (page.narration) parts.push({ speaker: null, text: page.narration });
  for (const l of page.lines) parts.push({ speaker: names[l.speaker] ?? l.speaker, text: l.text });
  if (page.decision) parts.push({ speaker: null, text: page.decision.prompt });
  return parts;
}

// ------------------------------------------------------------------ Quizzes

const iconOption = z.object({ icon: z.string().min(1).max(8), label: z.string().min(1).max(160), correct: z.boolean() });
const oneCorrect = (options: { correct: boolean }[]) => options.filter((o) => o.correct).length === 1;

export const quizConfig = {
  choose_illustration: z.object({ options: z.array(iconOption).min(2).max(4).refine(oneCorrect), explanation: z.string().max(300) }),
  spot_the_mistake: z.object({ options: z.array(iconOption).min(2).max(6).refine(oneCorrect), explanation: z.string().max(300) }),
  true_false: z.object({
    statements: z.array(z.object({ text: z.string().min(1).max(200), answer: z.boolean(), explanation: z.string().max(300) })).min(1).max(6),
  }),
  order_steps: z.object({ steps: z.array(z.string().min(1).max(120)).min(2).max(6), explanation: z.string().max(300) }),
  table_setting: z
    .object({
      slots: z.array(z.object({ id: z.string().min(1).max(30), label: z.string().min(1).max(80) })).min(2).max(8),
      items: z.array(z.object({ id: z.string().min(1).max(30), icon: z.string().min(1).max(8), label: z.string().min(1).max(80), slot: z.string() })).min(2).max(8),
      explanation: z.string().max(300),
    })
    .refine((c) => c.items.every((i) => c.slots.some((s) => s.id === i.slot)), "Every item needs a real place"),
  // Many good answers: any option marked good is right (social and feelings scenarios).
  scenario: z.object({
    options: z.array(z.object({ icon: z.string().min(1).max(16), label: z.string().min(1).max(160), good: z.boolean() })).min(2).max(6)
      .refine((o) => o.some((x) => x.good), "At least one good answer"),
    explanation: z.string().max(300),
  }),
  match: z.object({
    pairs: z.array(z.object({ left: z.string().min(1).max(120), right: z.string().min(1).max(60) })).min(2).max(6),
    explanation: z.string().max(300),
  }),
} as const;

export type QuizType = keyof typeof quizConfig;

export type Quiz =
  | { id: string; title: string; prompt: string; isSample: boolean; type: "choose_illustration"; config: z.infer<typeof quizConfig.choose_illustration> }
  | { id: string; title: string; prompt: string; isSample: boolean; type: "spot_the_mistake"; config: z.infer<typeof quizConfig.spot_the_mistake> }
  | { id: string; title: string; prompt: string; isSample: boolean; type: "true_false"; config: z.infer<typeof quizConfig.true_false> }
  | { id: string; title: string; prompt: string; isSample: boolean; type: "order_steps"; config: z.infer<typeof quizConfig.order_steps> }
  | { id: string; title: string; prompt: string; isSample: boolean; type: "scenario"; config: z.infer<typeof quizConfig.scenario> }
  | { id: string; title: string; prompt: string; isSample: boolean; type: "match"; config: z.infer<typeof quizConfig.match> }
  | { id: string; title: string; prompt: string; isSample: boolean; type: "table_setting"; config: z.infer<typeof quizConfig.table_setting> };

export function parseQuiz(row: { id: string; type: string; title: string; prompt: string; config: unknown; is_sample: boolean }): Quiz | null {
  if (!(row.type in quizConfig)) return null;
  const parsed = quizConfig[row.type as QuizType].safeParse(row.config);
  if (!parsed.success) return null;
  return { id: row.id, title: row.title, prompt: row.prompt, isSample: row.is_sample, type: row.type, config: parsed.data } as Quiz;
}

/** A fixed shuffle (same order on server and client) so items never start in the answer order. */
export function stableShuffle<T>(items: T[], seed: string): T[] {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const j = h % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  // Never hand back the answer order itself.
  if (out.length > 1 && out.every((v, i) => v === items[i])) out.push(out.shift() as T);
  return out;
}

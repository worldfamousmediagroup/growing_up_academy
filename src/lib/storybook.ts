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

/** A file of a book, by name only. The reader adds the address, and the server checks who may open it. */
const pictureFile = z.string().regex(/^[a-z0-9][a-z0-9-]{0,60}\.(webp|jpg|png)$/);
export const picture = z.object({
  file: pictureFile,
  alt: z.string().min(1).max(700),
  // Words shown on a prop in the picture, kept as live text: left, top, width and height as shares of the picture.
  sign: z.object({ at: z.array(z.number().min(0).max(1)).length(4), lines: z.array(z.string().min(1).max(40)).min(1).max(4) }).optional(),
});
export type Picture = z.infer<typeof picture>;

/** A run of words, and who says them out loud (nobody: the narrator). */
const run = z.object({ s: z.string().min(1).max(40).optional(), t: z.string().min(1).max(1200) });
export type Run = z.infer<typeof run>;

export const pageContent = z.object({
  scene: z.enum(SCENES).default("classroom"),
  cast: z.array(z.string().min(1).max(40)).max(8).default([]),
  title: z.string().max(120).optional(),
  narration: z.string().max(600).default(""),
  lines: z.array(line).max(6).default([]),
  tip: z.string().max(200).optional(),
  decision: decision.optional(),
  achievement: z.object({ badge: z.string(), number: z.number().int().min(1).max(10) }).optional(),
  // Illustrated editions: a painted picture with the story's paragraphs beside it, or one of the book's activities.
  picture: picture.optional(),
  paras: z.array(z.array(run).min(1).max(40)).max(40).optional(),
  activity: z.number().int().min(1).max(20).optional(),
});
export type PageContent = z.infer<typeof pageContent>;

export const PAGE_LAYOUTS = ["intro", "story", "challenge", "activity", "recap", "certificate"] as const;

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
  for (const p of page.paras ?? []) for (const r of p) if (r.t.trim()) parts.push({ speaker: r.s ? (names[r.s] ?? r.s) : null, text: r.t.trim() });
  if (page.decision) parts.push({ speaker: null, text: page.decision.prompt });
  return parts;
}

// ------------------------------------------------------------------ Quizzes

const SHORT = z.string().min(1).max(400);
/** Shared by every quiz: a big picture above the answers, and something to talk about afterwards. */
const extras = { picture: picture.optional(), think: SHORT.optional() };
const iconOption = z.object({
  icon: z.string().min(1).max(8).optional(),
  label: z.string().min(1).max(160),
  correct: z.boolean(),
  picture: picture.optional(),
  response: SHORT.optional(),
}).refine((o) => o.icon || o.picture, "Every choice needs a picture");
const oneCorrect = (options: { correct: boolean }[]) => options.filter((o) => o.correct).length === 1;

export const quizConfig = {
  choose_illustration: z.object({ options: z.array(iconOption).min(2).max(4).refine(oneCorrect), explanation: z.string().max(300), ...extras }),
  spot_the_mistake: z.union([
    z.object({ options: z.array(iconOption).min(2).max(6).refine(oneCorrect), explanation: z.string().max(300), ...extras }),
    // One busy picture with several things to find. The choices are words, so it can be solved without seeing it.
    z.object({
      finds: z.array(z.object({ text: z.string().min(1).max(200), real: z.boolean() })).min(3).max(12).refine((f) => f.some((x) => x.real), "Something to find"),
      explanation: z.string().max(300),
      ...extras,
      picture,
    }),
  ]),
  true_false: z.object({
    statements: z.array(z.object({ text: z.string().min(1).max(200), answer: z.boolean(), explanation: z.string().max(300) })).min(1).max(6),
  }),
  order_steps: z.object({ steps: z.array(z.string().min(1).max(120)).min(2).max(6), pictures: z.array(picture).max(6).optional(), explanation: z.string().max(300), ...extras })
    .refine((c) => !c.pictures || c.pictures.length === c.steps.length, "One picture for each step"),
  table_setting: z
    .object({
      slots: z.array(z.object({ id: z.string().min(1).max(30), label: z.string().min(1).max(80) })).min(2).max(8),
      items: z.array(z.object({ id: z.string().min(1).max(30), icon: z.string().min(1).max(8), label: z.string().min(1).max(80), slot: z.string() })).min(2).max(8),
      explanation: z.string().max(300),
    })
    .refine((c) => c.items.every((i) => c.slots.some((s) => s.id === i.slot)), "Every item needs a real place"),
  // Many good answers: any option marked good is right (social and feelings scenarios).
  scenario: z.object({
    options: z.array(z.object({ icon: z.string().min(1).max(16).optional(), label: z.string().min(1).max(160), good: z.boolean(), response: SHORT.optional() })).min(2).max(6)
      .refine((o) => o.some((x) => x.good), "At least one good answer"),
    explanation: z.string().max(300),
    ...extras,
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

// ---------------------------------------------------------------- Packages

/**
 * A finished book as one file: words, picture descriptions and activities.
 * scripts/books/build_book_package.py writes it and Manage Books loads it as a
 * private draft; the pictures are uploaded beside it.
 */
const packagePage = z.looseObject({ layout: z.enum(PAGE_LAYOUTS), title: z.string().min(1).max(120) }).superRefine((page, ctx) => {
  const parsed = pageContent.safeParse(page);
  if (!parsed.success) ctx.addIssue({ code: "custom", message: parsed.error.issues[0].message, path: parsed.error.issues[0].path as (string | number)[] });
  else if (!parsed.data.picture && !parsed.data.activity) ctx.addIssue({ code: "custom", message: "This page has no picture" });
});
const packageActivity = z.object({ type: z.string(), title: z.string().min(1).max(120), prompt: z.string().min(1).max(400), config: z.unknown() })
  .refine((a) => parseQuiz({ id: "x", is_sample: false, ...a, config: a.config }) !== null, "This activity is not complete");

export const bookPackage = z
  .object({
    slug: z.string().regex(/^[a-z0-9-]{2,60}$/),
    number: z.number().int().min(1).max(999).optional(),
    title: z.string().min(1).max(120),
    subtitle: z.string().max(160).default(""),
    summary: z.string().min(1).max(600),
    ages: z.tuple([z.number().int().min(3).max(18), z.number().int().min(3).max(18)]).default([7, 13]),
    program: z.string().optional(),
    related_programs: z.array(z.string()).max(6).default([]),
    objectives: z.array(z.string().min(1).max(160)).max(12).default([]),
    discussion_questions: z.array(z.string().min(1).max(240)).max(8).default([]),
    home_practice: z.string().max(400).default(""),
    cover: z.object({ file: pictureFile, alt: z.string().min(1).max(700) }),
    pages: z.array(packagePage).min(1).max(80),
    activities: z.array(packageActivity).max(20).default([]),
  })
  .refine((b) => b.pages.every((p) => p.activity === undefined || Number(p.activity) <= b.activities.length), "A page points to an activity that is not there");
export type BookPackage = z.infer<typeof bookPackage>;

/**
 * The words of an illustrated page as plain text for the page editor: a blank
 * line between paragraphs, and {name} before words somebody says out loud.
 */
export function parasToText(paras: Run[][]): string {
  return paras.map((p) => p.map((r) => (r.s ? `{${r.s}}${r.t}` : r.t)).join("")).join("\n\n");
}

export function textToParas(text: string): Run[][] {
  return text.replace(/\r/g, "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean).map((p) => {
    const runs: Run[] = [];
    let at = 0;
    for (const m of p.matchAll(/\{([a-z-]+)\}([\u201c"][^\u201d"]*[\u201d"])/g)) {
      if (m.index > at) runs.push({ t: p.slice(at, m.index) });
      runs.push({ s: m[1], t: m[2] });
      at = m.index + m[0].length;
    }
    if (at < p.length) runs.push({ t: p.slice(at) });
    return runs;
  });
}

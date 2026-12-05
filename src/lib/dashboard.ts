/**
 * The student dashboard's numbers, worked out from real records only.
 * Pure functions (unit tested) plus one server loader. Nothing here is a
 * score: stars only ever go up, and nothing compares one child to another.
 */
import type { AdventureData, AdventureItem } from "@/lib/journey/adventure";

export type LessonProgressRow = { lesson_id: string; status: string };
export type ReadingRow = { storybook_id: string; finished: boolean };
export type SubmissionRow = { id: string; achievement_id: string; status: string };

/**
 * Stars: one for every lesson finished, every storybook finished and every
 * real-world challenge a grown-up approved. A challenge waiting for approval
 * earns nothing yet.
 */
export function countStars(progress: LessonProgressRow[], reading: ReadingRow[], submissions: SubmissionRow[]) {
  const lessons = new Set(progress.filter((p) => p.status === "completed").map((p) => p.lesson_id)).size;
  const books = new Set(reading.filter((r) => r.finished).map((r) => r.storybook_id)).size;
  const challenges = new Set(submissions.filter((s) => s.status === "approved").map((s) => s.achievement_id)).size;
  return lessons + books + challenges;
}

const LESSON_HREF = /^\/student\/lesson\/([0-9a-f-]{36})$/;

/**
 * Which lesson "Continue Learning" opens. In order: the lesson the child was
 * last in the middle of on their plan, the plan's next unfinished lesson, any
 * lesson they started and did not finish, then the first lesson they have not
 * finished in the starter course. Returns a lesson id or null.
 */
export function pickContinueLesson(opts: {
  adventure: Pick<AdventureData, "resume"> | null;
  items: AdventureItem[];
  progress: LessonProgressRow[];
  starterLessonIds: string[];
}) {
  const fromHref = (href: string | undefined | null) => (href ? (LESSON_HREF.exec(href)?.[1] ?? null) : null);
  const completed = new Set(opts.progress.filter((p) => p.status === "completed").map((p) => p.lesson_id));
  const resume = fromHref(opts.adventure?.resume?.href);
  if (resume && !completed.has(resume)) return resume;
  for (const item of opts.items) {
    const id = item.kind === "lesson" && item.state !== "done" ? fromHref(item.href) : null;
    if (id && !completed.has(id)) return id;
  }
  const started = opts.progress.find((p) => p.status === "started" && !completed.has(p.lesson_id));
  if (started) return started.lesson_id;
  return opts.starterLessonIds.find((id) => !completed.has(id)) ?? null;
}

export type JourneyBar = {
  /** Words above the bar: the child's next real milestone, or a friendly default. */
  label: string;
  done: number;
  total: number;
  /** The Charm School level the child holds, if any (for example "Charm Crew Member"). */
  level: string | null;
};

/**
 * The Growth Journey bar: steps finished toward the next milestone on the
 * child's approved plan. With no plan, it counts the starter course instead.
 */
export function journeyBar(opts: {
  milestone: { title: string } | null;
  planDone: number;
  planTotal: number;
  starterDone: number;
  starterTotal: number;
  levels: { title: string }[];
}): JourneyBar {
  const level = opts.levels.length ? opts.levels[opts.levels.length - 1].title : null;
  if (opts.planTotal > 0) {
    return { label: opts.milestone?.title ?? "My next milestone", done: opts.planDone, total: opts.planTotal, level };
  }
  return { label: "Finish my first course", done: opts.starterDone, total: opts.starterTotal, level };
}

/**
 * At most three goals on the dashboard. Goals still being worked on get the
 * places first; any room left shows recently achieved goals (checked), which
 * are listed first so progress is celebrated.
 */
export function dashboardGoals(active: { id: string; title: string }[], achieved: { id: string; title: string }[]) {
  const open = active.slice(0, 3).map((g) => ({ ...g, achieved: false }));
  const done = achieved.slice(0, 3 - open.length).map((g) => ({ ...g, achieved: true }));
  return [...done, ...open];
}

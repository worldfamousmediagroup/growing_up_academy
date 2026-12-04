/**
 * The child's "My Adventure" panel, built from the approved plan as the child
 * device sees it (titles and links only, never reasons or parent answers).
 * Pure functions so the panel's choices can be unit tested.
 */

export type AdventureItem = {
  id: string;
  kind: "welcome" | "lesson" | "storybook" | "game" | "achievement";
  title: string;
  horizon: 7 | 30 | 90;
  sort_order: number;
  is_premium: boolean;
  href: string;
  state: "planned" | "started" | "waiting" | "done";
};

export type AdventureData = {
  has_plan: boolean;
  welcome_done: boolean;
  favorites: string[];
  interests: { value: string; label: string }[];
  items: AdventureItem[];
  programs: { title: string; is_premium: boolean; place: string | null; color: string | null }[];
  milestones: { title: string; horizon: number }[];
  resume: { title: string; href: string } | null;
};

const SAFE_HREF = /^\/student(\/[a-z0-9-]+)*(\/[0-9a-f-]{36})?(#challenge-[0-9a-f-]{36})?$/;

/** Reads the database answer defensively: anything unexpected is dropped. */
export function readAdventure(raw: unknown): AdventureData | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (r.has_plan !== true) return null;
  const list = <T,>(v: unknown) => (Array.isArray(v) ? (v as T[]) : []);
  const items = list<AdventureItem>(r.items).filter(
    (i) => typeof i?.title === "string" && typeof i.href === "string" && SAFE_HREF.test(i.href) && [7, 30, 90].includes(i.horizon),
  );
  const resume = r.resume as { title?: unknown; href?: unknown } | null;
  return {
    has_plan: true,
    welcome_done: r.welcome_done === true,
    favorites: list<string>(r.favorites).filter((f) => typeof f === "string"),
    interests: list<{ value: string; label: string }>(r.interests).filter((i) => typeof i?.value === "string" && typeof i.label === "string"),
    items,
    programs: list<AdventureData["programs"][number]>(r.programs).filter((p) => typeof p?.title === "string"),
    milestones: list<AdventureData["milestones"][number]>(r.milestones).filter((m) => typeof m?.title === "string"),
    resume: resume && typeof resume.title === "string" && typeof resume.href === "string" && SAFE_HREF.test(resume.href)
      ? { title: resume.title, href: resume.href }
      : null,
  };
}

/** Premium items stay out of the child's panel when the family has not unlocked them; no prices or upgrade prompts. */
export function visibleItems(data: AdventureData, premium: boolean) {
  return data.items.filter((i) => premium || !i.is_premium);
}

/** Today's adventure: the first unfinished activity, earliest horizon first. Challenges come from their own tile. */
export function todaysAdventure(items: AdventureItem[]) {
  return items.find((i) => i.kind !== "achievement" && i.kind !== "welcome" && i.state !== "done") ?? null;
}

/** Up to three suitable first activities for the welcome's "pick one" step. */
export function firstPicks(items: AdventureItem[]) {
  return items.filter((i) => (i.kind === "lesson" || i.kind === "storybook") && i.state !== "done").slice(0, 3);
}

/** This month's real-world challenges, unfinished first. */
export function challenges(items: AdventureItem[]) {
  return items
    .filter((i) => i.kind === "achievement" && i.horizon <= 30)
    .sort((a, b) => Number(a.state === "done") - Number(b.state === "done") || a.horizon - b.horizon || a.sort_order - b.sort_order)
    .slice(0, 4);
}

/** Courses and books on the adventure, with finished ones starred. */
export function adventureList(items: AdventureItem[]) {
  return items.filter((i) => i.kind === "lesson" || i.kind === "storybook").slice(0, 8);
}

/**
 * Progress toward the next milestone: the share of first-month activities
 * finished, as a growing plant. Not a score, and it never goes down because
 * of a missed day.
 */
export function milestoneGrowth(data: AdventureData, items: AdventureItem[]) {
  const next = data.milestones.find((m) => m.horizon <= 30) ?? data.milestones[0] ?? null;
  const month = items.filter((i) => i.horizon <= 30 && i.kind !== "welcome");
  const done = month.filter((i) => i.state === "done").length;
  const stage = month.length === 0 ? 0 : Math.min(4, Math.floor((done / month.length) * 4 + (done > 0 ? 1 : 0)));
  return { milestone: next, done, total: month.length, stage };
}

/**
 * Which campus buildings a child can enter (Jay's choice, 2026-12-04:
 * "Finish Charm School first").
 *
 * - The Welcome Hall, Charm School (with its Dining Etiquette Hall), the
 *   Storybook Library and the Every Ability Center are always open.
 * - Every other building opens once the child has finished one Charm School
 *   course (every lesson in it).
 * - The Premium plan rule still applies on top, and a building being built
 *   stays "being built".
 */

export type PlaceState = "open" | "coming_later" | "locked";
/** Why a building is closed: the child still has to finish Charm School, and/or the family needs Premium. */
export type LockReason = "charm" | "premium";

export const CHARM_PROGRAM = "charm-school";
export const CHARM_PLACE = "charm-school";
const ALWAYS_OPEN_FEATURES = new Set(["welcome", "library", "every_ability"]);

export type CharmCourse = { title: string; lessonIds: string[] };
export type CharmProgress = {
  /** True once every lesson of at least one Charm School course is finished. */
  done: boolean;
  /** The Charm School courses to name in the message, in order. */
  courses: string[];
  /** Lessons finished and lessons in total, for the course closest to done. */
  finished: number;
  total: number;
};

/** Works out whether the child has finished a Charm School course. */
export function charmProgress(courses: CharmCourse[], completed: Set<string>): CharmProgress {
  const real = courses.filter((c) => c.lessonIds.length > 0);
  let best = { finished: 0, total: real[0]?.lessonIds.length ?? 0 };
  let done = false;
  for (const c of real) {
    const finished = c.lessonIds.filter((id) => completed.has(id)).length;
    if (finished === c.lessonIds.length) done = true;
    if (finished / c.lessonIds.length > best.finished / Math.max(best.total, 1)) best = { finished, total: c.lessonIds.length };
  }
  // With no Charm School course published there is nothing to finish, so nothing is held back.
  return { done: done || real.length === 0, courses: real.map((c) => c.title), ...best };
}

/** True when this building never waits for Charm School. */
export function alwaysOpen(place: { feature: string | null; program: { slug: string } | null }) {
  if (place.program) return place.program.slug === CHARM_PROGRAM;
  return ALWAYS_OPEN_FEATURES.has(place.feature ?? "");
}

/** The state of one building for this child, and why it is closed. */
export function placeState(
  place: { feature: string | null; program: { slug: string; release_state: string; requires_premium: boolean } | null },
  premium: boolean,
  charmDone: boolean,
): { state: PlaceState; needs: LockReason[] } {
  if (place.program && place.program.release_state !== "available") return { state: "coming_later", needs: [] };
  const needs: LockReason[] = [];
  if (!charmDone && !alwaysOpen(place)) needs.push("charm");
  if (place.program?.requires_premium && !premium) needs.push("premium");
  return { state: needs.length ? "locked" : "open", needs };
}

/** "First Impressions", or "First Impressions" or "Good Manners", with curly quotes. */
function courseNames(courses: string[]) {
  const q = courses.map((c) => `“${c}”`);
  if (q.length <= 1) return q[0] ?? "";
  return `${q.slice(0, -1).join(", ")} or ${q[q.length - 1]}`;
}

/** The friendly sentence a child sees on a closed building. */
export function lockMessage(needs: LockReason[], charm: Pick<CharmProgress, "courses">, thing: "building" | "lesson" = "building"): string {
  const parts: string[] = [];
  if (needs.includes("charm")) {
    parts.push(
      charm.courses.length > 1
        ? `This ${thing} opens when you finish a Charm School course. Try ${courseNames(charm.courses)}!`
        : `This ${thing} opens when you finish the ${courseNames(charm.courses)} course in Charm School. You can do it!`,
    );
  }
  if (needs.includes("premium")) {
    parts.push(needs.includes("charm")
      ? "It also needs the Premium plan, so ask your grown-up about it too."
      : `This ${thing} opens with the Premium plan. Ask your grown-up about it.`);
  }
  return parts.join(" ");
}

/** A short label for the list of places, such as "Finish “First Impressions” first". */
export function lockLabel(needs: LockReason[], charm: Pick<CharmProgress, "courses">): string {
  if (needs.includes("charm")) return charm.courses.length === 1 ? `Finish ${courseNames(charm.courses)} first` : "Finish Charm School first";
  return "Ask your grown-up";
}

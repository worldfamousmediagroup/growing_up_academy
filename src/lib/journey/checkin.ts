/**
 * Monthly check-ins and the weekly report. Plain rules, no scores: progress
 * is described in words a parent chose, and nothing here ranks a child.
 */

export const CHECKIN_DAYS = 30;

export const GOAL_PROGRESS = [
  { value: "starting", label: "Just getting started" },
  { value: "some", label: "Some progress" },
  { value: "big", label: "Big progress" },
  { value: "reached", label: "Goal reached!" },
] as const;
export type GoalProgress = (typeof GOAL_PROGRESS)[number]["value"];

export const PACE = [
  { value: "too_easy", label: "Too easy" },
  { value: "about_right", label: "About right" },
  { value: "too_hard", label: "Too hard" },
] as const;
export type Pace = (typeof PACE)[number]["value"];

const DAY = 24 * 60 * 60 * 1000;

/** When the next monthly check-in is due: 30 days after the plan was approved or the last check-in. */
export function nextCheckIn(approvedAt: string | null, lastCheckInAt: string | null, now = new Date()) {
  const from = [approvedAt, lastCheckInAt].filter((d): d is string => !!d).map((d) => new Date(d).getTime());
  if (from.length === 0) return null;
  const due = new Date(Math.max(...from) + CHECKIN_DAYS * DAY);
  return { due, isDue: due.getTime() <= now.getTime(), days: Math.max(0, Math.ceil((due.getTime() - now.getTime()) / DAY)) };
}

/** Old goals next to new ones: what stays, what is new, what was set aside. */
export function compareGoals(oldGoals: string[], newGoals: string[]) {
  const before = new Set(oldGoals);
  const after = new Set(newGoals);
  return {
    kept: newGoals.filter((g) => before.has(g)),
    added: newGoals.filter((g) => !before.has(g)),
    dropped: oldGoals.filter((g) => !after.has(g)),
    changed: oldGoals.length !== newGoals.length || newGoals.some((g, i) => oldGoals[i] !== g),
  };
}

/** A plan update is worth offering when goals changed or the pace is off. */
export function suggestPlanUpdate(goalsChanged: boolean, pace: Pace, progress: Record<string, string>) {
  const reasons: string[] = [];
  if (goalsChanged) reasons.push("Your goals for the next month changed.");
  if (pace === "too_hard") reasons.push("Activities felt too hard, so the new plan can use easier versions.");
  if (pace === "too_easy") reasons.push("Activities felt too easy, so the new plan can add more challenge.");
  if (Object.values(progress).includes("reached")) reasons.push("A goal was reached, so the plan can move on to what's next.");
  return reasons;
}

/** The difficulty a plan update would use, given the pace the parent chose. */
export function difficultyFor(current: "easier" | "matched" | "challenging", pace: Pace): "easier" | "matched" | "challenging" {
  if (pace === "too_hard") return current === "challenging" ? "matched" : "easier";
  if (pace === "too_easy") return current === "easier" ? "matched" : "challenging";
  return current;
}

/** Monday 00:00 UTC of the week containing `date`, and the Monday after. */
export function weekOf(date: Date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const offset = (d.getUTCDay() + 6) % 7;
  const start = new Date(d.getTime() - offset * DAY);
  return { start, end: new Date(start.getTime() + 7 * DAY) };
}

/** Parses ?week=YYYY-MM-DD; anything else, or a future week, means this week. */
export function parseWeek(raw: string | undefined, now = new Date()) {
  const current = weekOf(now);
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return current;
  const parsed = new Date(`${raw}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return current;
  const week = weekOf(parsed);
  return week.start > current.start ? current : week;
}

export const isoDay = (d: Date) => d.toISOString().slice(0, 10);

export type ReportEvent = { kind: "lesson" | "storybook" | "challenge" | "badge"; title: string; at: string };

/** The weekly report: what happened, grouped, with a friendly headline. Never a score. */
export function buildWeeklyReport(nickname: string, events: ReportEvent[], start: Date, end: Date) {
  const inWeek = events
    .filter((e) => {
      const t = new Date(e.at).getTime();
      return t >= start.getTime() && t < end.getTime();
    })
    .sort((a, b) => a.at.localeCompare(b.at));
  const count = (k: ReportEvent["kind"]) => inWeek.filter((e) => e.kind === k).length;
  const totals = { lesson: count("lesson"), storybook: count("storybook"), challenge: count("challenge"), badge: count("badge") };
  const headline =
    inWeek.length === 0
      ? `A quiet week for ${nickname}. That's fine: the plan simply picks up where it left off.`
      : totals.badge > 0
        ? `${nickname} earned ${totals.badge === 1 ? "a new badge" : `${totals.badge} new badges`} this week!`
        : `${nickname} kept learning this week. Every step counts.`;
  return { events: inWeek, totals, headline };
}

/**
 * The weekly learning calendar: planned activities placed on the family's
 * chosen days. Nothing here is a deadline. A missed day simply moves the
 * unfinished activities to the next session, and there are no streaks.
 */

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

/** Which weekdays a "days per week" choice uses (0 = Monday). Flexible suggests three spread-out days. */
export const DAY_PATTERNS: Record<string, number[]> = {
  "2": [1, 3],
  "3": [0, 2, 4],
  "4": [0, 1, 3, 4],
  "5": [0, 1, 2, 3, 4],
  flexible: [0, 2, 4],
};

export type ScheduleItem = { id: string; title: string; kind: string; horizon: number; done: boolean };
export type Session = { day: (typeof WEEKDAYS)[number]; items: ScheduleItem[] };

/** About five minutes an activity; at least one per session, at most four. */
export function perSession(minutes: number) {
  return Math.min(4, Math.max(1, Math.floor(minutes / 5)));
}

/**
 * Places this week's unfinished activities on the chosen days, earliest
 * horizon first. Real-world challenges go on their own line for the family
 * rather than inside a screen session.
 */
export function weekPlan(items: ScheduleItem[], days: string, minutes: number): { sessions: Session[]; challenges: ScheduleItem[]; later: number } {
  const pattern = DAY_PATTERNS[days] ?? DAY_PATTERNS.flexible;
  const open = items.filter((i) => !i.done).sort((a, b) => a.horizon - b.horizon);
  const screen = open.filter((i) => i.kind !== "achievement" && i.kind !== "program");
  const challenges = open.filter((i) => i.kind === "achievement").slice(0, 2);
  const size = perSession(minutes);
  const sessions: Session[] = pattern.map((d, n) => ({ day: WEEKDAYS[d], items: screen.slice(n * size, n * size + size) }));
  const placed = sessions.reduce((sum, s) => sum + s.items.length, 0);
  return { sessions, challenges, later: Math.max(0, screen.length - placed) };
}

/**
 * Spending limits. A job may start only if its estimate keeps every limit the
 * owner set; above `askAbove` it needs the owner's explicit approval.
 * All amounts are cents. A null limit means "no limit".
 */
export type BudgetSettings = {
  daily: number | null;
  weekly: number | null;
  monthly: number | null;
  perEpisode: number | null;
  perJob: number | null;
  askAbove: number | null;
};

export type Spent = { today: number; week: number; month: number; episode?: number };

export type BudgetDecision = { allowed: true; needsApproval: boolean } | { allowed: false; reason: string };

export function checkBudget(estimate: number, spent: Spent, limits: BudgetSettings): BudgetDecision {
  const over = (limit: number | null, used: number) => limit != null && used + estimate > limit;
  if (limits.perJob != null && estimate > limits.perJob) return { allowed: false, reason: `This job's estimate is above the per-job limit.` };
  if (over(limits.daily, spent.today)) return { allowed: false, reason: "This would go over today's limit." };
  if (over(limits.weekly, spent.week)) return { allowed: false, reason: "This would go over this week's limit." };
  if (over(limits.monthly, spent.month)) return { allowed: false, reason: "This would go over this month's limit." };
  if (spent.episode != null && over(limits.perEpisode, spent.episode)) return { allowed: false, reason: "This would go over this episode's limit." };
  return { allowed: true, needsApproval: limits.askAbove != null && estimate > limits.askAbove };
}

/** Start of today, this week (Monday) and this month, in UTC. */
export function periodStarts(now = new Date()) {
  const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const week = new Date(day);
  week.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  const month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  return { day, week, month };
}

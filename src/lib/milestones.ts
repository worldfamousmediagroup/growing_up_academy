/**
 * Goal milestones (Every Ability, Phase Three): small steps toward one goal.
 * Only a grown-up marks a step reached. Words stay encouraging: nothing is
 * ever late, failed or compared with another child.
 */

export type ChildMilestone = { goal_id: string; title: string; reached: boolean };

/** Reads child_goal_milestones output defensively. */
export function readChildMilestones(raw: unknown): ChildMilestone[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((m) => {
    const row = m as Partial<ChildMilestone>;
    if (typeof row.goal_id !== "string" || typeof row.title !== "string" || !row.title.trim()) return [];
    return [{ goal_id: row.goal_id, title: row.title, reached: row.reached === true }];
  });
}

/** Supportive progress words for one goal's steps. */
export function stepsLine(steps: { reached: boolean }[]): string {
  const total = steps.length;
  const done = steps.filter((s) => s.reached).length;
  if (total === 0) return "";
  if (done === 0) return `${total} small ${total === 1 ? "step" : "steps"} to try, one at a time.`;
  if (done >= total) return "Every step reached! Well done.";
  return `${done} of ${total} small steps reached. Keep going at your own pace.`;
}

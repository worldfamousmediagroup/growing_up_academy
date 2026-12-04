/**
 * My Growth Journey questionnaire logic. Pure functions over the question bank
 * (supabase/content/growth-journey.json, later the onboarding_* tables), so the
 * same rules run in the browser for display and on the server when saving.
 */

export type Condition = { min_age?: number; max_age?: number; goal?: string; interest?: string };
export type ShowWhen = { any?: Condition[]; all?: Condition[] };

export type Skill = {
  key: string;
  text: string;
  text_older?: string;
  objectives: string[];
  standard: boolean;
  min_age?: number;
  show_when?: ShowWhen;
};

export type Category = {
  key: string;
  letter: string;
  name: string;
  sensitive: boolean;
  min_age?: number;
  skills: Skill[];
};

export type Goal = { value: string; label: string; objectives: string[]; child_name: string };

export type QuestionBank = {
  version: number;
  categories: Category[];
  goals: Goal[];
  max_goals: number;
  skill_scale: { value: string; label: string; practice: number | null }[];
};

export type Context = { age: number; goals: string[]; interests: string[] };

/** Age bands used for question wording. 10 and up gets the older wording. */
export const OLDER_WORDING_AGE = 10;

function holds(c: Condition, ctx: Context): boolean {
  if (c.min_age !== undefined && ctx.age < c.min_age) return false;
  if (c.max_age !== undefined && ctx.age > c.max_age) return false;
  if (c.goal !== undefined && !ctx.goals.includes(c.goal)) return false;
  if (c.interest !== undefined && !ctx.interests.includes(c.interest)) return false;
  return true;
}

export function showWhen(rule: ShowWhen | undefined, ctx: Context): boolean {
  if (!rule) return true;
  if (rule.all && !rule.all.every((c) => holds(c, ctx))) return false;
  if (rule.any && !rule.any.some((c) => holds(c, ctx))) return false;
  return true;
}

export function skillApplies(category: Category, skill: Skill, ctx: Context): boolean {
  if (category.min_age !== undefined && ctx.age < category.min_age) return false;
  if (skill.min_age !== undefined && ctx.age < skill.min_age) return false;
  return showWhen(skill.show_when, ctx);
}

export function skillWording(skill: Skill, age: number): string {
  return age >= OLDER_WORDING_AGE && skill.text_older ? skill.text_older : skill.text;
}

/**
 * Skills shown in the standard flow: standard skills whose objectives overlap
 * the chosen goals, at most `perCategory` per category, in goal-rank order.
 * With no goals chosen, one standard skill per category is shown instead.
 */
export function standardSkills(bank: QuestionBank, ctx: Context, perCategory = 3) {
  const goalObjectives = new Set(
    ctx.goals.flatMap((g) => bank.goals.find((x) => x.value === g)?.objectives ?? []),
  );
  const out: { category: Category; skill: Skill }[] = [];
  for (const category of bank.categories) {
    const eligible = category.skills.filter((s) => s.standard && skillApplies(category, s, ctx));
    const picked =
      goalObjectives.size === 0
        ? eligible.slice(0, 1)
        : eligible.filter((s) => s.objectives.some((o) => goalObjectives.has(o))).slice(0, perCategory);
    for (const skill of picked) out.push({ category, skill });
  }
  return out;
}

/** Every skill that applies to this child, for the optional deeper assessment. */
export function deepSkills(bank: QuestionBank, ctx: Context) {
  return bank.categories.flatMap((category) =>
    category.skills.filter((s) => skillApplies(category, s, ctx)).map((skill) => ({ category, skill })),
  );
}

/** Server-side check: is this skill key one the child may be asked about? */
export function isAskable(bank: QuestionBank, skillKey: string, ctx: Context): boolean {
  return bank.categories.some((c) => c.skills.some((s) => s.key === skillKey && skillApplies(c, s, ctx)));
}

export function validGoals(bank: QuestionBank, goals: string[]): string[] {
  const known = new Set(bank.goals.map((g) => g.value));
  return [...new Set(goals.filter((g) => known.has(g)))].slice(0, bank.max_goals);
}

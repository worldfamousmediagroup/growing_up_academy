/**
 * My Growth Journey recommendation engine.
 *
 * Transparent, rules-based and deterministic: no AI and no outside service.
 * Eligibility rules are pass/fail and run before any scoring, so a high score
 * can never put an unsafe, unpublished, unreleased or unsuitable item in a plan.
 * Weights are configurable starting values from the brief, not validated
 * measurements. Every pick carries the reasons that produced it.
 */

export type Weights = { priorities: number; practice: number; readiness: number; interests: number; engagement: number };

export type Rules = {
  weights: Weights;
  goal_rank_factor: number[];
  max_programs: number;
  max_lessons_7_days: number;
  max_challenges_30_days: number;
};

export type GoalDef = { value: string; label: string; short: string; objectives: string[]; child_name: string };
export type InterestDef = { value: string; label: string; themes: string[] };
export type ObjectiveDef = { key: string; name: string; area: string };
export type SkillDef = { key: string; objectives: string[] };
export type ScaleDef = { value: string; practice: number | null };

export type Program = {
  slug: string;
  name: string;
  divisions: string[];
  release_state: "available" | "coming_later" | "hidden";
  published: boolean;
  premium: boolean;
  collection: "core" | "every_ability";
  themes: string[];
  objectives: string[];
};

export type ItemKind = "lesson" | "storybook" | "game" | "achievement";

export type Item = {
  kind: ItemKind;
  key: string;
  title: string;
  program: string;
  objectives: string[];
  divisions: string[];
  published: boolean;
  premium: boolean;
  minutes?: number;
  timed?: boolean;
  timer_free_version?: boolean;
  prerequisites?: string[];
  sort: number;
};

export type SkillAnswer = { answer: string; accommodated?: boolean; more_practice?: boolean };

export type Child = {
  nickname: string;
  age: number;
  division: string;
  difficulty?: "easier" | "matched" | "challenging";
  goals: string[];
  skills: Record<string, SkillAnswer>;
  interests: string[];
  comfort: string[];
  days: string;
  minutes: string;
  completed: string[];
  engaged_objectives?: Record<string, number>;
  entitled_premium: boolean;
  consent_active: boolean;
};

export type Definitions = {
  goals: GoalDef[];
  interests: InterestDef[];
  objectives: ObjectiveDef[];
  skills: SkillDef[];
  scale: ScaleDef[];
  rules: Rules;
};

export type Factor = keyof Weights;

export type ProgramPick = {
  program: string;
  name: string;
  score: number;
  factors: Record<Factor, number>;
  premium: boolean;
  can_open: boolean;
  goals: string[];
  interests: string[];
  reason: string;
};

export type PlanItem = {
  kind: ItemKind | "welcome";
  key: string;
  title: string;
  program?: string;
  horizon: 7 | 30 | 90;
  premium: boolean;
  can_open: boolean;
  reason: string;
};

export type Milestone = { goal: string; objective: string; title: string; child_title: string; horizon: 30 | 90 };

export type Plan = {
  programs: ProgramPick[];
  items: PlanItem[];
  milestones: Milestone[];
  coming_soon: { program: string; name: string }[];
  every_ability_suggestions: ProgramPick[];
  first_challenge?: PlanItem;
};

export type Exclusion = { key: string; rule: string };

const FACTORS: Factor[] = ["priorities", "practice", "readiness", "interests", "engagement"];

export function normalizedWeights(w: Weights): Weights {
  const total = FACTORS.reduce((s, f) => s + Math.max(0, w[f]), 0);
  if (total <= 0) throw new Error("Recommendation weights must add up to more than zero");
  return Object.fromEntries(FACTORS.map((f) => [f, Math.max(0, w[f]) / total])) as Weights;
}

/** Joins words the way people write them: "a", "a and b", "a, b and c". */
export function listWords(words: string[]): string {
  if (words.length <= 1) return words[0] ?? "";
  return `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
}

function sessionsPerWeek(days: string): number {
  const n = Number(days);
  return Number.isFinite(n) && n >= 1 ? Math.min(7, n) : 3;
}

function sessionMinutes(minutes: string): number {
  const n = Number(minutes);
  return Number.isFinite(n) && n > 0 ? n : 10;
}

/* ---------------- eligibility (pass/fail, never weighted) ---------------- */

export function programEligibility(p: Program, child: Child): string | null {
  if (!child.consent_active) return "consent";
  if (!p.published) return "unpublished";
  if (p.release_state !== "available") return "unreleased";
  if (!p.divisions.includes(child.division)) return "age_division";
  return null;
}

export function itemEligibility(item: Item, child: Child, completed: Set<string>): string | null {
  if (!child.consent_active) return "consent";
  if (!item.published) return "unpublished";
  if (item.divisions.length > 0 && !item.divisions.includes(child.division)) return "age_division";
  if (completed.has(item.key) && item.kind !== "game") return "already_done";
  if ((item.prerequisites ?? []).some((p) => !completed.has(p))) return "prerequisites";
  if (item.timed && child.comfort.includes("no-timers") && !item.timer_free_version) return "comfort_no_timers";
  return null;
}

/* ---------------------------- scoring ---------------------------- */

type RankedGoal = { factor: number; objectives: string[] };

function rankedGoals(defs: Definitions, child: Child): RankedGoal[] {
  return child.goals.map((g, rank) => ({
    factor: defs.rules.goal_rank_factor[rank] ?? 0,
    objectives: defs.goals.find((x) => x.value === g)?.objectives ?? [],
  }));
}

/**
 * Parent-priority fit (0 to 1): the best-matching goal counts by its rank and by
 * how much of that goal the item covers; each further goal it serves adds a little.
 */
export function priorityFit(objectives: string[], goals: RankedGoal[]): number {
  const fits = goals
    .map((g) => {
      const covered = g.objectives.filter((o) => objectives.includes(o)).length;
      return covered ? g.factor * (0.5 + 0.5 * (covered / g.objectives.length)) : 0;
    })
    .filter((f) => f > 0)
    .sort((a, b) => b - a);
  if (!fits.length) return 0;
  return Math.min(1, fits[0] + 0.1 * (fits.length - 1));
}

function goalObjectiveWeights(defs: Definitions, child: Child): Map<string, number> {
  const out = new Map<string, number>();
  child.goals.forEach((g, rank) => {
    const factor = defs.rules.goal_rank_factor[rank] ?? 0;
    const goal = defs.goals.find((x) => x.value === g);
    for (const o of goal?.objectives ?? []) out.set(o, Math.max(out.get(o) ?? 0, factor));
  });
  return out;
}

/** How much room for practice the parent's answers show for each objective (0 to 1). */
export function practiceByObjective(defs: Definitions, child: Child): Map<string, number> {
  const sums = new Map<string, { total: number; n: number }>();
  for (const [key, a] of Object.entries(child.skills)) {
    const skill = defs.skills.find((s) => s.key === key);
    if (!skill) continue;
    let value: number | null;
    if (a.more_practice) value = 1;
    else if (a.answer === "prefer_not") value = null;
    else if (a.accommodated) value = 0.1; // doing it with supports that work counts as doing it
    else value = defs.scale.find((s) => s.value === a.answer)?.practice ?? null;
    if (value === null) continue;
    for (const o of skill.objectives) {
      const cur = sums.get(o) ?? { total: 0, n: 0 };
      sums.set(o, { total: cur.total + value, n: cur.n + 1 });
    }
  }
  return new Map([...sums].map(([o, { total, n }]) => [o, total / n]));
}

/** Objectives the parent marked Not applicable on every linked skill. */
export function notApplicableObjectives(defs: Definitions, child: Child): Set<string> {
  const na = new Map<string, boolean>();
  for (const [key, a] of Object.entries(child.skills)) {
    const skill = defs.skills.find((s) => s.key === key);
    for (const o of skill?.objectives ?? []) na.set(o, (na.get(o) ?? true) && a.answer === "not_applicable");
  }
  return new Set([...na].filter(([, v]) => v).map(([o]) => o));
}

function childThemes(defs: Definitions, child: Child): Map<string, string> {
  const themes = new Map<string, string>();
  for (const i of child.interests) {
    const def = defs.interests.find((x) => x.value === i);
    for (const t of def?.themes ?? []) if (!themes.has(t)) themes.set(t, def!.label.toLowerCase());
  }
  return themes;
}

function scoreObjectives(
  objectives: string[],
  themes: string[],
  ctx: {
    goals: RankedGoal[];
    practice: Map<string, number>;
    themes: Map<string, string>;
    engaged: Record<string, number>;
    completedShare: number;
    w: Weights;
  },
) {
  const priorities = priorityFit(objectives, ctx.goals);
  const practiceValues = objectives.map((o) => ctx.practice.get(o)).filter((v): v is number => v !== undefined);
  const practice = practiceValues.length ? Math.max(...practiceValues) : 0;
  const readiness = 1 - 0.8 * ctx.completedShare;
  const interestHits = themes.filter((t) => ctx.themes.has(t));
  const interests = Math.min(1, interestHits.length / 2);
  const engagement = Math.min(1, objectives.reduce((s, o) => s + (ctx.engaged[o] ?? 0), 0) / 5);
  const factors: Record<Factor, number> = { priorities, practice, readiness, interests, engagement };
  const score = FACTORS.reduce((s, f) => s + ctx.w[f] * factors[f], 0);
  return { score, factors, interestLabels: [...new Set(interestHits.map((t) => ctx.themes.get(t)!))] };
}

/* --------------------------- explanation --------------------------- */

export function explainProgram(name: string, nickname: string, goalShorts: string[], interestLabels: string[], practice: boolean): string {
  const parts: string[] = [];
  if (goalShorts.length) {
    parts.push(
      `you selected ${listWords(goalShorts)} as ${goalShorts.length === 1 ? "an important goal" : "important goals"}`,
    );
  }
  if (interestLabels.length) parts.push(`${nickname} loves ${listWords(interestLabels)}`);
  if (practice && parts.length < 2) parts.push(`it adds practice in areas you asked about`);
  if (parts.length === 0) return `We suggest ${name} as a good fit for ${nickname}'s age and interests.`;
  return `We recommend ${name} because ${parts.join(", and ")}.`;
}

/* ------------------------------ plan ------------------------------ */

export function recommend(defs: Definitions, child: Child, programs: Program[], items: Item[]): Plan {
  const w = normalizedWeights(defs.rules.weights);
  const completed = new Set(child.completed);
  const goalWeights = goalObjectiveWeights(defs, child);
  const ranked = rankedGoals(defs, child);
  const practice = practiceByObjective(defs, child);
  const na = notApplicableObjectives(defs, child);
  const themes = childThemes(defs, child);
  const engaged = child.engaged_objectives ?? {};
  const canOpen = (premium: boolean) => !premium || child.entitled_premium;

  const lessonsByProgram = new Map<string, Item[]>();
  for (const i of items) if (i.kind === "lesson") lessonsByProgram.set(i.program, [...(lessonsByProgram.get(i.program) ?? []), i]);

  const pick = (p: Program): ProgramPick => {
    const lessons = lessonsByProgram.get(p.slug) ?? [];
    const completedShare = lessons.length ? lessons.filter((l) => completed.has(l.key)).length / lessons.length : 0;
    const objectives = p.objectives.filter((o) => !na.has(o));
    const s = scoreObjectives(objectives, p.themes, { goals: ranked, practice, themes, engaged, completedShare, w });
    const goals = child.goals.filter((g) => defs.goals.find((x) => x.value === g)?.objectives.some((o) => objectives.includes(o)));
    const goalShorts = goals.map((g) => defs.goals.find((x) => x.value === g)!.short);
    return {
      program: p.slug,
      name: p.name,
      score: Math.round(s.score * 1000) / 1000,
      factors: s.factors,
      premium: p.premium,
      can_open: canOpen(p.premium),
      goals,
      interests: s.interestLabels,
      reason: explainProgram(p.name, child.nickname, goalShorts, s.interestLabels, s.factors.practice >= 0.5),
    };
  };

  const eligible = programs.filter((p) => programEligibility(p, child) === null);
  const core = eligible.filter((p) => p.collection === "core").map(pick);
  const relevant = core
    .filter((p) => (child.goals.length ? p.factors.priorities > 0 : p.score > 0))
    .sort((a, b) => b.score - a.score || a.program.localeCompare(b.program));

  // Pick programs: always cover the top goal first, then by score.
  const chosen: ProgramPick[] = [];
  const top = child.goals[0];
  const topPick = relevant.find((p) => top && p.goals.includes(top));
  if (topPick) chosen.push(topPick);
  for (const p of relevant) {
    if (chosen.length >= defs.rules.max_programs) break;
    if (!chosen.includes(p)) chosen.push(p);
  }
  chosen.sort((a, b) => b.score - a.score || a.program.localeCompare(b.program));
  const chosenSlugs = new Set(chosen.map((c) => c.program));

  const goalObjectiveSet = new Set(goalWeights.keys());
  const itemRelevance = (i: Item) =>
    i.objectives.filter((o) => !na.has(o)).reduce((m, o) => Math.max(m, (goalWeights.get(o) ?? 0) + 0.5 * (practice.get(o) ?? 0)), 0);
  const itemReason = (i: Item) => {
    const goals = child.goals
      .filter((g) => defs.goals.find((x) => x.value === g)?.objectives.some((o) => i.objectives.includes(o)))
      .map((g) => defs.goals.find((x) => x.value === g)!.short);
    if (goals.length) return `Practices ${listWords(goals)}.`;
    const program = programs.find((p) => p.slug === i.program);
    return program ? `Part of ${program.name}, recommended for ${child.nickname}.` : `Builds on ${child.nickname}'s plan.`;
  };
  // An item is only usable when its own program is eligible for this child too.
  const eligibleSlugs = new Set(eligible.map((p) => p.slug));
  const usable = items.filter((i) => eligibleSlugs.has(i.program) && itemEligibility(i, child, completed) === null);
  const toPlan = (i: Item, horizon: 7 | 30 | 90): PlanItem => ({
    kind: i.kind,
    key: i.key,
    title: i.title,
    program: i.program,
    horizon,
    premium: i.premium,
    can_open: canOpen(i.premium),
    reason: itemReason(i),
  });

  // Lessons from chosen programs, goal-linked lessons first, then program order.
  const programRank = new Map(chosen.map((c, idx) => [c.program, idx]));
  const lessons = usable
    .filter((i) => i.kind === "lesson" && chosenSlugs.has(i.program))
    .sort(
      (a, b) =>
        Number(b.objectives.some((o) => goalObjectiveSet.has(o))) - Number(a.objectives.some((o) => goalObjectiveSet.has(o))) ||
        programRank.get(a.program)! - programRank.get(b.program)! ||
        a.sort - b.sort,
    );
  const minutes = sessionMinutes(child.minutes);
  const firstWeekCount = Math.max(3, Math.min(defs.rules.max_lessons_7_days, sessionsPerWeek(child.days)));
  const fitsSession = (i: Item) => (i.minutes ?? 0) <= Math.max(minutes, 5) + 5;

  const planItems: PlanItem[] = [
    { kind: "welcome", key: "welcome", title: "Meet the Charm Crew", horizon: 7, premium: false, can_open: true, reason: "A friendly start to the academy." },
  ];
  const used = new Set<string>();
  const add = (i: Item, h: 7 | 30 | 90) => {
    if (used.has(i.key)) return;
    used.add(i.key);
    planItems.push(toPlan(i, h));
  };

  // First 7 days: only content the family can open now, sized to the session.
  const openNow = (i: Item) => canOpen(i.premium);
  const books = usable
    .filter((i) => i.kind === "storybook" && itemRelevance(i) > 0)
    .sort((a, b) => itemRelevance(b) - itemRelevance(a) || a.sort - b.sort);
  const games = usable
    .filter((i) => i.kind === "game" && itemRelevance(i) > 0)
    .sort((a, b) => itemRelevance(b) - itemRelevance(a) || a.sort - b.sort);
  // Goal-linked items come first; other lessons from the chosen programs only fill any gap.
  const linked = (i: Item) => i.objectives.some((o) => goalObjectiveSet.has(o));
  const weekOne = [
    ...lessons.filter((l) => openNow(l) && fitsSession(l) && linked(l)),
    ...books.filter(openNow),
    ...games.filter(openNow),
    ...lessons.filter((l) => openNow(l) && fitsSession(l) && !linked(l)),
  ];
  for (const i of weekOne.slice(0, firstWeekCount)) add(i, 7);

  // First 30 days: up to 12 more goal-linked lessons, 2 storybooks, games.
  lessons.filter((l) => !used.has(l.key) && linked(l)).slice(0, 12).forEach((l) => add(l, 30));
  books.filter((b) => !used.has(b.key)).slice(0, 2).forEach((b) => add(b, 30));
  games.filter((g) => !used.has(g.key)).slice(0, 2).forEach((g) => add(g, 30));
  // First 90 days: the rest of the chosen programs' lessons and books.
  lessons.filter((l) => !used.has(l.key)).forEach((l) => add(l, 90));
  books.filter((b) => !used.has(b.key)).slice(0, 2).forEach((b) => add(b, 90));

  // Real-world challenges, taken in turn from each goal (goal 1 first) so every goal gets practice.
  const byGoal = child.goals.map((g) => {
    const objectives = defs.goals.find((x) => x.value === g)?.objectives ?? [];
    return usable
      .filter((i) => i.kind === "achievement" && i.objectives.some((o) => objectives.includes(o) && !na.has(o)))
      .sort((a, b) => Number(chosenSlugs.has(b.program)) - Number(chosenSlugs.has(a.program)) || Number(a.premium) - Number(b.premium) || a.sort - b.sort);
  });
  const challenges: Item[] = [];
  for (let round = 0; byGoal.some((list) => list.length > round); round++)
    for (const list of byGoal) if (list[round] && !challenges.includes(list[round])) challenges.push(list[round]);
  const firstChallenge = challenges.find(openNow);
  if (firstChallenge) add(firstChallenge, 7);
  challenges.filter((c) => !used.has(c.key)).slice(0, defs.rules.max_challenges_30_days - 1).forEach((c) => add(c, 30));
  challenges.filter((c) => !used.has(c.key)).slice(0, 6).forEach((c) => add(c, 90));

  // Milestones: one per top goal at 30 days, then up to two more at 90 days.
  const milestones: Milestone[] = [];
  for (const [rank, g] of child.goals.entries()) {
    const goal = defs.goals.find((x) => x.value === g);
    const objective = goal?.objectives.find((o) => !na.has(o));
    if (!goal || !objective) continue;
    const name = defs.objectives.find((o) => o.key === objective)?.name ?? goal.short;
    milestones.push({
      goal: g,
      objective,
      title: `Practices ${name.charAt(0).toLowerCase()}${name.slice(1)} with the right amount of support`,
      child_title: goal.child_name,
      horizon: rank === 0 ? 30 : 90,
    });
    if (milestones.length >= 3) break;
  }

  const comingSoon = programs
    .filter((p) => p.release_state === "coming_later" && p.collection === "core" && p.divisions.includes(child.division))
    .map((p) => ({ program: p.slug, name: p.name }));

  const everyAbility = eligible
    .filter((p) => p.collection === "every_ability")
    .map(pick)
    .filter((p) => p.factors.priorities > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return {
    programs: chosen,
    items: planItems,
    milestones,
    coming_soon: comingSoon,
    every_ability_suggestions: everyAbility,
    first_challenge: planItems.find((i) => i.key === firstChallenge?.key),
  };
}

/**
 * What the child's own device may see: approved items with friendly titles,
 * no reasons, scores, answers or goal wording from the parent.
 */
export function childView(plan: Plan, goals: GoalDef[]) {
  return {
    adventure: plan.items.filter((i) => i.can_open).map(({ kind, key, title, program, horizon }) => ({ kind, key, title, program, horizon })),
    goals: plan.milestones.map((m) => m.child_title ?? goals.find((g) => g.value === m.goal)?.child_name),
  };
}

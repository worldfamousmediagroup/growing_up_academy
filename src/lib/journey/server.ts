import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { bank as starterBank } from "./bank";
import type { Child, Definitions, GoalDef, InterestDef, Item, Program } from "./engine";
import type { Category, QuestionBank, ShowWhen } from "./questions";

/**
 * Loads the published questionnaire and the objective map from the database,
 * so admins can change questions, mappings and weights without code changes.
 * Interest themes per program still come from the starter bank (Phase Two moves
 * them into the admin builder).
 */

type Option = { value: string; label: string; short?: string; child_name?: string; goal?: string };
type QuestionRow = {
  key: string;
  kind: string;
  chapter: string;
  prompt: string;
  prompt_older: string | null;
  options: Option[] | Record<string, Option[]>[];
  objectives: string[];
  is_standard: boolean;
  is_sensitive: boolean;
  min_age: number | null;
  show_when: ShowWhen | null;
  sort_order: number;
  category: { key: string } | null;
};

export type Questionnaire = {
  versionId: string;
  version: number;
  isSample: boolean;
  bank: QuestionBank;
  options: Record<string, Option[]>;
  prompts: Record<string, string>;
  sensitive: Set<string>;
  schedule: Record<string, Option[]>;
  defs: Definitions;
};

/** The live questionnaire, or (for the admin preview) a given version. */
export async function loadQuestionnaire(db: SupabaseClient, versionId?: string): Promise<Questionnaire | null> {
  const base = db.from("onboarding_versions").select("id, version, is_sample");
  const { data: version } = await (versionId ? base.eq("id", versionId) : base.eq("status", "published")).maybeSingle();
  if (!version) return null;
  const [{ data: cats }, { data: qs }, { data: objectives }, { data: maps }, { data: rules }] = await Promise.all([
    db.from("assessment_categories").select("key, letter, name, sensitive, min_age, sort_order").eq("version_id", version.id).order("sort_order"),
    db
      .from("assessment_questions")
      .select("key, kind, chapter, prompt, prompt_older, options, objectives, is_standard, is_sensitive, min_age, show_when, sort_order, category:assessment_categories(key)")
      .eq("version_id", version.id)
      .is("archived_at", null)
      .order("sort_order"),
    db.from("learning_objectives").select("key, name, area").is("archived_at", null),
    db.from("objective_mappings").select("objective_key, target_kind, target_key").in("target_kind", ["goal", "strength"]),
    db.from("recommendation_rules").select("*").eq("version_id", version.id).maybeSingle(),
  ]);
  const questions = (qs ?? []) as unknown as QuestionRow[];
  const categories: Category[] = (cats ?? []).map((c) => ({
    key: c.key,
    letter: c.letter,
    name: c.name,
    sensitive: c.sensitive,
    ...(c.min_age ? { min_age: c.min_age } : {}),
    skills: questions
      .filter((q) => q.kind === "skill" && q.category?.key === c.key)
      .map((q) => ({
        key: q.key,
        text: q.prompt,
        ...(q.prompt_older ? { text_older: q.prompt_older } : {}),
        objectives: q.objectives,
        standard: q.is_standard,
        ...(q.min_age ? { min_age: q.min_age } : {}),
        ...(q.show_when ? { show_when: q.show_when } : {}),
      })),
  }));
  const options: Record<string, Option[]> = {};
  const prompts: Record<string, string> = {};
  const sensitive = new Set<string>();
  let schedule: Record<string, Option[]> = {};
  for (const q of questions) {
    if (q.kind === "skill") continue;
    prompts[q.key] = q.prompt;
    if (q.is_sensitive) sensitive.add(q.key);
    if (q.kind === "schedule") schedule = (q.options as Record<string, Option[]>[])[0] ?? {};
    else options[q.key] = q.options as Option[];
  }
  const objectivesFor = (kind: string, key: string) =>
    (maps ?? []).filter((m) => m.target_kind === kind && m.target_key === key).map((m) => m.objective_key);
  const goals: GoalDef[] = (options.goals ?? []).map((g) => ({
    value: g.value,
    label: g.label,
    short: g.short ?? g.label.toLowerCase(),
    child_name: g.child_name ?? g.label,
    objectives: objectivesFor("goal", g.value),
  }));
  const interests: InterestDef[] = (options.interests ?? []).map((i) => ({
    value: i.value,
    label: i.label,
    themes: starterBank.interests.find((s) => s.value === i.value)?.themes ?? [],
  }));
  const scale = starterBank.skill_scale;
  const bank: QuestionBank = { version: version.version, categories, goals, max_goals: 5, skill_scale: scale };
  const defs: Definitions = {
    goals,
    interests,
    objectives: objectives ?? [],
    skills: categories.flatMap((c) => c.skills.map((s) => ({ key: s.key, objectives: s.objectives }))),
    scale,
    rules: rules
      ? {
          weights: {
            priorities: rules.weight_priorities,
            practice: rules.weight_practice,
            readiness: rules.weight_readiness,
            interests: rules.weight_interests,
            engagement: rules.weight_engagement,
          },
          goal_rank_factor: (rules.goal_rank_factor as (number | string)[]).map(Number),
          max_programs: rules.max_programs,
          max_lessons_7_days: rules.max_lessons_7_days,
          max_challenges_30_days: rules.max_challenges_30_days,
        }
      : starterBank.rules,
  };
  return { versionId: version.id, version: version.version, isSample: version.is_sample, bank, options, prompts, sensitive, schedule, defs };
}

type ProgramRow = {
  id: string;
  slug: string;
  name: string;
  collection?: string | null;
  release_state: Program["release_state"];
  requires_premium: boolean;
  status: string;
  program_divisions: { divisions: { slug: string } | null }[];
};

/** The catalog as the engine sees it. Only published content is ever returned by row-level security. */
export async function loadCatalog(db: SupabaseClient): Promise<{ programs: Program[]; items: Item[] }> {
  const [{ data: progs }, { data: maps }, { data: lessons }, { data: books }, { data: achievements }] = await Promise.all([
    db.from("programs").select("id, slug, name, release_state, requires_premium, status, collection, program_divisions(divisions(slug))").order("sort_order"),
    db.from("objective_mappings").select("objective_key, target_kind, target_key").in("target_kind", ["program", "course", "lesson", "storybook", "badge", "achievement"]),
    db
      .from("lessons")
      .select("id, slug, title, estimated_minutes, sort_order, status, course:courses(slug, sort_order, status, program_id)")
      .eq("status", "published"),
    db.from("storybooks").select("id, slug, title, book_number, status, program_id").eq("status", "published"),
    db
      .from("achievements")
      .select("id, number, title, status, badge:badges(slug, status, sort_order, achievement_program:achievement_programs(program_id))")
      .eq("status", "published"),
  ]);
  const map = new Map<string, string[]>();
  for (const m of maps ?? []) {
    const k = `${m.target_kind}:${m.target_key}`;
    map.set(k, [...(map.get(k) ?? []), m.objective_key]);
  }
  const rows = (progs ?? []) as unknown as ProgramRow[];
  const byId = new Map(rows.map((p) => [p.id, p]));
  const programs: Program[] = rows.map((p) => ({
    slug: p.slug,
    name: p.name,
    divisions: p.program_divisions.map((d) => d.divisions?.slug).filter((s): s is string => !!s),
    release_state: p.release_state,
    published: p.status === "published",
    premium: p.requires_premium,
    collection: p.collection === "every_ability" ? "every_ability" : "core",
    themes: starterBank.catalog.programs[p.slug]?.themes ?? [],
    objectives: map.get(`program:${p.slug}`) ?? [],
  }));
  const divisionsOf = (programId: string | null | undefined) => (programId ? byId.get(programId)?.program_divisions.map((d) => d.divisions?.slug).filter((s): s is string => !!s) ?? [] : []);
  const items: Item[] = [];
  for (const l of lessons ?? []) {
    const course = l.course as unknown as { slug: string; sort_order: number; status: string; program_id: string } | null;
    const program = course ? byId.get(course.program_id) : undefined;
    if (!course || !program || course.status !== "published") continue;
    items.push({
      kind: "lesson",
      key: `lesson:${l.id}`,
      title: l.title,
      program: program.slug,
      objectives: map.get(`lesson:${l.slug}`) ?? map.get(`course:${course.slug}`) ?? [],
      divisions: divisionsOf(course.program_id),
      published: true,
      premium: program.requires_premium,
      minutes: l.estimated_minutes,
      sort: course.sort_order * 100 + l.sort_order,
    });
  }
  for (const b of books ?? []) {
    const program = b.program_id ? byId.get(b.program_id) : undefined;
    items.push({
      kind: "storybook",
      key: `storybook:${b.slug}`,
      title: b.title,
      program: program?.slug ?? "charm-school",
      objectives: map.get(`storybook:${b.slug}`) ?? [],
      divisions: divisionsOf(b.program_id),
      published: true,
      premium: program?.requires_premium ?? false,
      sort: b.book_number,
    });
  }
  for (const a of achievements ?? []) {
    const badge = a.badge as unknown as { slug: string; status: string; sort_order: number; achievement_program: { program_id: string | null } | null } | null;
    if (!badge || badge.status !== "published") continue;
    const program = badge.achievement_program?.program_id ? byId.get(badge.achievement_program.program_id) : undefined;
    items.push({
      kind: "achievement",
      key: `achievement:${a.id}`,
      title: a.title,
      program: program?.slug ?? "charm-school",
      objectives: map.get(`achievement:${a.id}`) ?? map.get(`badge:${badge.slug}`) ?? [],
      divisions: [],
      published: true,
      premium: program?.requires_premium ?? false,
      sort: badge.sort_order * 100 + a.number,
    });
  }
  return { programs, items };
}

/** Everything the child has already finished, so plans never repeat it. */
export async function loadCompleted(db: SupabaseClient, childId: string): Promise<string[]> {
  const [{ data: lessons }, { data: books }, { data: subs }] = await Promise.all([
    db.from("lesson_progress").select("lesson_id").eq("child_id", childId).eq("status", "completed"),
    db.from("storybook_progress").select("storybook:storybooks(slug)").eq("child_id", childId).not("finished_at", "is", null),
    db.from("achievement_submissions").select("achievement_id").eq("child_id", childId).eq("status", "approved"),
  ]);
  return [
    ...(lessons ?? []).map((l) => `lesson:${l.lesson_id}`),
    ...(books ?? []).map((b) => `storybook:${(b.storybook as unknown as { slug: string } | null)?.slug}`),
    ...(subs ?? []).map((s) => `achievement:${s.achievement_id}`),
  ];
}

export type Answers = Record<string, { value: unknown; accommodated: boolean; more_practice: boolean }>;

const asList = (v: unknown) => (Array.isArray(v) ? v.map(String) : []);

/** Turns saved onboarding answers into the engine's child input. */
export function childFromAnswers(
  base: Pick<Child, "nickname" | "age" | "division" | "completed" | "entitled_premium" | "consent_active"> & { difficulty?: Child["difficulty"] },
  answers: Answers,
  skillKeys: Set<string>,
): Child {
  const schedule = (answers.schedule?.value ?? {}) as { days?: string; minutes?: string };
  const skills: Child["skills"] = {};
  for (const [key, a] of Object.entries(answers)) {
    if (!skillKeys.has(key) || typeof a.value !== "string") continue;
    skills[key] = { answer: a.value, accommodated: a.accommodated, more_practice: a.more_practice };
  }
  return {
    ...base,
    goals: asList(answers.goals?.value),
    skills,
    interests: asList(answers.interests?.value),
    comfort: asList(answers.comfort?.value),
    days: String(schedule.days ?? "flexible"),
    minutes: String(schedule.minutes ?? "10"),
  };
}

"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { engagedObjectives } from "@/lib/journey/adapt";
import { z } from "zod";
import { requireParent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { approximateAge } from "@/lib/divisions";
import { recommend } from "@/lib/journey/engine";
import { isAskable, validGoals } from "@/lib/journey/questions";
import { goalsFromOnboarding, profileFromOnboarding } from "@/lib/journey/every-ability";
import { readProfile } from "@/lib/learning-profile";
import { childFromAnswers, loadCatalog, loadCompleted, loadQuestionnaire, type Answers } from "@/lib/journey/server";

const uuid = z.string().uuid();

async function ownChild(childId: string) {
  const adult = await requireParent();
  const supabase = await createClient();
  const { data: child } = await supabase
    .from("child_profiles")
    .select("id, household_id, nickname, birth_year, difficulty, division:divisions(slug)")
    .eq("id", uuid.parse(childId))
    .eq("household_id", adult.householdId)
    .maybeSingle();
  if (!child) redirect("/parent");
  return { adult, supabase, child };
}

/** Starts (or resumes) onboarding for one child. Never copies a sibling's answers. */
export async function startJourney(form: FormData) {
  const childId = String(form.get("childId"));
  const { adult, supabase, child } = await ownChild(childId);
  // "quick" is the 5-step setup (redesign brief); anything else is the detailed assessment.
  const first = form.get("mode") === "quick" ? "quick-child" : "about";
  const { data: open } = await supabase.from("onboarding_sessions").select("id, current_step").eq("child_id", child.id).eq("status", "in_progress").maybeSingle();
  if (open) redirect(`/parent/journey/${child.id}?step=${encodeURIComponent(open.current_step ?? first)}`);
  {
    const { data: version } = await supabase.from("onboarding_versions").select("id").eq("status", "published").maybeSingle();
    if (!version) redirect("/parent?journey=unavailable");
    const { error } = await supabase
      .from("onboarding_sessions")
      .insert({ household_id: adult.householdId, child_id: child.id, version_id: version.id, started_by: adult.id, current_step: first });
    if (error?.code === "42501") redirect("/parent/consent");
  }
  redirect(`/parent/journey/${child.id}?step=${first}`);
}

const answerSchema = z.object({
  key: z.string().regex(/^[a-z0-9-]+$/).max(80),
  value: z.union([
    z.string().max(200),
    z.array(z.string().max(80)).max(30),
    z.object({ days: z.string().max(10), minutes: z.string().max(4), times: z.array(z.string().max(20)).max(5), involvement: z.string().max(20) }),
  ]),
  accommodated: z.boolean().optional(),
  more_practice: z.boolean().optional(),
});
const saveSchema = z.object({ step: z.string().max(80), answers: z.array(answerSchema).max(40), depth: z.enum(["standard", "deep"]).optional() });

const PROFILE_FIELDS: Record<string, "strengths" | "traits" | "environment" | "progress_hopes"> = {
  strengths: "strengths",
  traits: "traits",
  environment: "environment",
  "progress-hopes": "progress_hopes",
};

export type SaveResult = { ok: boolean; message?: string };

/**
 * Saves one screen's answers. Every key and value is checked against the
 * published questionnaire on the server, so a hidden or unknown question can
 * never be answered by accident.
 */
export async function saveJourneyStep(childId: string, input: unknown): Promise<SaveResult> {
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Some answers could not be read. Please try again." };
  const { adult, supabase, child } = await ownChild(childId);
  const [{ data: session }, questionnaire] = await Promise.all([
    supabase.from("onboarding_sessions").select("id").eq("child_id", child.id).eq("status", "in_progress").maybeSingle(),
    loadQuestionnaire(supabase),
  ]);
  if (!session || !questionnaire) return { ok: false, message: "This onboarding has finished or is not available. Please start again from your dashboard." };

  const { data: saved } = await supabase.from("assessment_responses").select("question_key, value").eq("session_id", session.id);
  const prior = Object.fromEntries((saved ?? []).map((r) => [r.question_key, r.value]));
  const merged = { ...prior, ...Object.fromEntries(parsed.data.answers.map((a) => [a.key, a.value])) };
  const ctx = {
    age: approximateAge(child.birth_year),
    goals: Array.isArray(merged.goals) ? (merged.goals as string[]) : [],
    interests: Array.isArray(merged.interests) ? (merged.interests as string[]) : [],
  };
  const scale = new Set(questionnaire.bank.skill_scale.map((s) => s.value));
  const rows = [];
  for (const a of parsed.data.answers) {
    const isSkill = questionnaire.defs.skills.some((s) => s.key === a.key);
    if (isSkill) {
      if (!isAskable(questionnaire.bank, a.key, ctx) || typeof a.value !== "string" || !scale.has(a.value)) continue;
    } else if (a.key === "goals") {
      a.value = validGoals(questionnaire.bank, Array.isArray(a.value) ? a.value : []);
    } else if (a.key === "schedule") {
      if (typeof a.value !== "object" || Array.isArray(a.value)) continue;
    } else if (a.key === "language") {
      const allowed = (questionnaire.options.language ?? []).map((o) => o.value);
      if (typeof a.value !== "string" || !allowed.includes(a.value)) continue;
    } else if (a.key === "difficulty") {
      if (typeof a.value !== "string" || !["easier", "matched", "challenging"].includes(a.value)) continue;
    } else {
      const allowed = new Set((questionnaire.options[a.key] ?? []).map((o) => o.value));
      if (allowed.size === 0) continue;
      const list = Array.isArray(a.value) ? a.value.filter((v) => allowed.has(v)) : [];
      a.value = list;
    }
    rows.push({
      session_id: session.id,
      household_id: adult.householdId,
      child_id: child.id,
      question_key: a.key,
      value: a.value,
      accommodated: !!a.accommodated,
      more_practice: !!a.more_practice,
      answered_by: adult.id,
    });
  }
  if (rows.length) {
    const { error } = await supabase.from("assessment_responses").upsert(rows, { onConflict: "session_id,question_key" });
    if (error) return { ok: false, message: "We could not save that answer. Please try again." };
  }

  // Answers that also live on the child's profile.
  const byKey = Object.fromEntries(rows.map((r) => [r.question_key, r.value]));
  const profileUpdate: Record<string, unknown> = {};
  if (typeof byKey.language === "string") profileUpdate.preferred_language = byKey.language;
  if (typeof byKey.difficulty === "string") profileUpdate.difficulty = byKey.difficulty;
  if (Object.keys(profileUpdate).length) await supabase.from("child_profiles").update(profileUpdate).eq("id", child.id);

  const journey: Record<string, unknown> = {};
  for (const [key, column] of Object.entries(PROFILE_FIELDS)) if (Array.isArray(byKey[key])) journey[column] = byKey[key];
  const schedule = byKey.schedule as { days?: string; minutes?: string; times?: string[]; involvement?: string } | undefined;
  if (schedule) {
    if (["2", "3", "4", "5", "flexible"].includes(schedule.days ?? "")) journey.days = schedule.days;
    const minutes = Number(schedule.minutes);
    if (Number.isInteger(minutes) && minutes >= 3 && minutes <= 60) journey.minutes = minutes;
    journey.times = (schedule.times ?? []).filter((t) => ["before-school", "after-school", "evening", "weekends", "flexible"].includes(t));
    if (["together", "supervise", "review", "approve", "flexible"].includes(schedule.involvement ?? "")) journey.involvement = schedule.involvement;
  }
  if (Object.keys(journey).length) {
    await supabase
      .from("child_journey_profiles")
      .upsert({ child_id: child.id, household_id: adult.householdId, ...journey, updated_at: new Date().toISOString() }, { onConflict: "child_id" });
  }

  await supabase
    .from("onboarding_sessions")
    .update({ current_step: parsed.data.step, updated_at: new Date().toISOString(), ...(parsed.data.depth ? { depth: parsed.data.depth } : {}) })
    .eq("id", session.id);
  return { ok: true };
}

/** Finishes onboarding, runs the recommender and saves a draft plan for the parent to review. */
export async function finishJourney(childId: string): Promise<SaveResult> {
  const { adult, supabase, child } = await ownChild(childId);
  const [{ data: session }, questionnaire, catalog, completed, { data: consent }, { data: premium }] = await Promise.all([
    supabase.from("onboarding_sessions").select("id, version_id").eq("child_id", child.id).eq("status", "in_progress").maybeSingle(),
    loadQuestionnaire(supabase),
    loadCatalog(supabase),
    loadCompleted(supabase, child.id),
    supabase.rpc("has_active_consent", { target: adult.householdId }),
    supabase.rpc("household_has_entitlement", { target: adult.householdId, wanted: "premium_programs" }),
  ]);
  if (!session || !questionnaire) return { ok: false, message: "This onboarding has already finished." };
  const { data: saved } = await supabase.from("assessment_responses").select("question_key, value, accommodated, more_practice").eq("session_id", session.id);
  const answers: Answers = Object.fromEntries((saved ?? []).map((r) => [r.question_key, { value: r.value, accommodated: r.accommodated, more_practice: r.more_practice }]));
  const engineChild = childFromAnswers(
    {
      nickname: child.nickname,
      age: approximateAge(child.birth_year),
      division: (child.division as unknown as { slug: string } | null)?.slug ?? "junior",
      difficulty: child.difficulty as "easier" | "matched" | "challenging",
      completed,
      entitled_premium: !!premium,
      consent_active: !!consent,
    },
    answers,
    new Set(questionnaire.defs.skills.map((s) => s.key)),
  );
  // Finished lessons, books and approved challenges count toward engagement, except lessons that felt too hard.
  const { data: hard } = await supabase.from("lesson_feelings").select("lesson_id").eq("child_id", child.id).eq("feeling", "too_hard");
  engineChild.engaged_objectives = engagedObjectives(catalog.items, completed, (hard ?? []).map((h) => h.lesson_id));
  const plan = recommend(questionnaire.defs, engineChild, catalog.programs, catalog.items);

  // Any earlier unapproved draft for this child is replaced by the new one.
  await supabase.from("learning_plans").delete().eq("child_id", child.id).eq("status", "draft");
  const { data: saved_plan, error } = await supabase
    .from("learning_plans")
    .insert({
      household_id: adult.householdId,
      child_id: child.id,
      session_id: session.id,
      version_id: session.version_id,
      created_by: adult.id,
      rules_snapshot: questionnaire.defs.rules,
      // Optional Every Ability courses, shown apart from the plan; never added without the parent.
      suggestions: plan.every_ability_suggestions.map((p) => ({ program: p.program, name: p.name, reason: p.reason, premium: p.premium })),
    })
    .select("id")
    .single();
  if (error || !saved_plan) return { ok: false, message: "We could not build the plan. Please try again." };

  const programItems = plan.programs.map((p, i) => ({
    plan_id: saved_plan.id,
    household_id: adult.householdId,
    kind: "program",
    item_key: `program:${p.program}`,
    title: p.name,
    program_slug: p.program,
    horizon: 30,
    sort_order: i,
    reason: p.reason,
    factors: p.factors,
    is_premium: p.premium,
  }));
  const items = plan.items.map((it, i) => ({
    plan_id: saved_plan.id,
    household_id: adult.householdId,
    kind: it.kind,
    item_key: it.key,
    title: it.title,
    program_slug: it.program ?? null,
    horizon: it.horizon,
    sort_order: i,
    reason: it.reason,
    factors: {},
    is_premium: it.premium,
  }));
  // Every row carries the same columns: a bulk insert sends null for any missing one.
  const { error: itemsError } = await supabase.from("learning_plan_items").insert([...programItems, ...items]);
  if (itemsError) return { ok: false, message: "We could not save the plan. Please try again." };
  if (plan.milestones.length) {
    await supabase.from("learning_milestones").insert(
      plan.milestones.map((m, i) => ({
        plan_id: saved_plan.id,
        household_id: adult.householdId,
        goal: m.goal,
        objective_key: m.objective,
        title: m.title,
        child_title: m.child_title,
        horizon: m.horizon,
        sort_order: i,
      })),
    );
  }
  await shareWithEveryAbility(supabase, child.id, adult.householdId, answers, questionnaire.options.goals ?? []);
  await supabase.from("onboarding_sessions").update({ status: "completed", completed_at: new Date().toISOString(), current_step: "done" }).eq("id", session.id);
  revalidatePath("/parent");
  return { ok: true };
}

/**
 * Copies comfort, communication and environment answers into the child's
 * Every Ability learning profile (only ever turning settings on), and the
 * chosen goals into the child's goals list, so nothing is asked twice.
 */
async function shareWithEveryAbility(
  supabase: Awaited<ReturnType<typeof createClient>>,
  childId: string,
  householdId: string,
  answers: Answers,
  goalOptions: { value: string; label: string; child_name?: string }[],
) {
  const list = (key: string) => {
    const v = answers[key]?.value;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  };
  const [{ data: row }, { data: goals }] = await Promise.all([
    supabase.from("learning_profiles").select("*").eq("child_id", childId).maybeSingle(),
    supabase.from("learning_goals").select("id, title, source, status").eq("child_id", childId),
  ]);
  const { profile, changed } = profileFromOnboarding(readProfile(row), {
    comfort: list("comfort"),
    communication: list("communication"),
    environment: list("environment"),
  });
  if (changed.length) {
    const { error } = await supabase.from("learning_profiles").upsert({ child_id: childId, household_id: householdId, ...profile });
    if (!error) {
      await supabase.rpc("log_audit", { p_action: "learning_profile.onboarding", p_target_type: "child", p_target_id: childId, p_details: { changed } });
    }
  }
  const { replace, add } = goalsFromOnboarding(list("goals"), goalOptions, goals ?? []);
  if (replace.length) await supabase.from("learning_goals").delete().in("id", replace).eq("child_id", childId);
  // One at a time: the 20-active-goal limit stops the rest, never the whole list.
  for (const goal of add) {
    const { error } = await supabase
      .from("learning_goals")
      .insert({ child_id: childId, household_id: householdId, title: goal.title, rank: goal.rank, source: "onboarding" });
    if (error) break;
  }
}

export async function approvePlan(form: FormData) {
  const { supabase, child } = await ownChild(String(form.get("childId")));
  await supabase.rpc("approve_learning_plan", { plan: uuid.parse(String(form.get("planId"))) });
  revalidatePath("/parent");
  redirect(`/parent/journey/${child.id}/plan?approved=1`);
}

export async function setPlanItemStatus(form: FormData) {
  const { supabase, child } = await ownChild(String(form.get("childId")));
  const status = form.get("status") === "removed" ? "removed" : "planned";
  await supabase.from("learning_plan_items").update({ status, source: "parent" }).eq("id", uuid.parse(String(form.get("itemId"))));
  revalidatePath(`/parent/journey/${child.id}/plan`);
}

/**
 * Change answers: a new session for the same child, starting from that child's
 * own latest answers (never a sibling's). Earlier plans stay in history.
 */
export async function retakeJourney(form: FormData) {
  const { adult, supabase, child } = await ownChild(String(form.get("childId")));
  await supabase.from("onboarding_sessions").update({ status: "abandoned" }).eq("child_id", child.id).eq("status", "in_progress");
  const [{ data: last }, { data: version }] = await Promise.all([
    supabase.from("onboarding_sessions").select("id").eq("child_id", child.id).eq("status", "completed").order("completed_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("onboarding_versions").select("id").eq("status", "published").maybeSingle(),
  ]);
  if (!version) redirect("/parent?journey=unavailable");
  const { data: session } = await supabase
    .from("onboarding_sessions")
    .insert({ household_id: adult.householdId, child_id: child.id, version_id: version.id, started_by: adult.id, current_step: "about" })
    .select("id")
    .single();
  if (session && last) {
    const { data: old } = await supabase.from("assessment_responses").select("question_key, value, accommodated, more_practice").eq("session_id", last.id);
    if (old?.length) {
      await supabase.from("assessment_responses").insert(
        old.map((r) => ({ ...r, session_id: session.id, household_id: adult.householdId, child_id: child.id, answered_by: adult.id })),
      );
    }
  }
  redirect(`/parent/journey/${child.id}?step=about`);
}

/**
 * Adds a course to the child's current plan by hand: an Every Ability
 * suggestion the parent chose, or any available course for the child's
 * division. Hidden or unreleased programs can never be added.
 */
export async function addProgramToPlan(form: FormData) {
  const { adult, supabase, child } = await ownChild(String(form.get("childId")));
  const planId = uuid.parse(String(form.get("planId")));
  const slug = String(form.get("program") ?? "");
  const back = String(form.get("back") ?? "") === "plan" ? `/parent/journey/${child.id}/plan` : `/parent/children/${child.id}/journey`;
  if (!/^[a-z0-9-]{2,60}$/.test(slug)) redirect(`${back}?error=program`);
  const division = (child.division as unknown as { slug: string } | null)?.slug ?? "junior";
  const [{ data: plan }, { data: program }] = await Promise.all([
    supabase.from("learning_plans").select("id").eq("id", planId).eq("child_id", child.id).in("status", ["draft", "approved"]).maybeSingle(),
    supabase.from("programs").select("slug, name, release_state, requires_premium, program_divisions(divisions(slug))").eq("slug", slug).maybeSingle(),
  ]);
  const divisions = ((program?.program_divisions ?? []) as unknown as { divisions: { slug: string } | null }[]).map((d) => d.divisions?.slug);
  if (!plan || !program || program.release_state !== "available" || !divisions.includes(division)) redirect(`${back}?error=program`);
  const { count } = await supabase.from("learning_plan_items").select("id", { count: "exact", head: true }).eq("plan_id", plan.id).eq("kind", "program");
  const { error } = await supabase.from("learning_plan_items").upsert(
    {
      plan_id: plan.id,
      household_id: adult.householdId,
      kind: "program",
      item_key: `program:${program.slug}`,
      title: program.name,
      program_slug: program.slug,
      horizon: 30,
      sort_order: (count ?? 0) + 1,
      reason: "You added this course.",
      factors: {},
      is_premium: program.requires_premium,
      source: "parent",
      status: "planned",
    },
    { onConflict: "plan_id,kind,item_key" },
  );
  if (error) redirect(`${back}?error=program`);
  revalidatePath(back);
  redirect(`${back}?added=${program.slug}`);
}

const scheduleSchema = z.object({
  days: z.enum(["2", "3", "4", "5", "flexible"]),
  minutes: z.coerce.number().int().min(3).max(60),
  times: z.array(z.enum(["before-school", "after-school", "evening", "weekends", "flexible"])).max(5),
  involvement: z.enum(["together", "supervise", "review", "approve", "flexible"]),
});

/** Changes the weekly schedule. Missed days never count against the child. */
export async function saveJourneySchedule(form: FormData) {
  const { adult, supabase, child } = await ownChild(String(form.get("childId")));
  const parsed = scheduleSchema.safeParse({
    days: form.get("days"),
    minutes: form.get("minutes"),
    times: form.getAll("times").map(String),
    involvement: form.get("involvement"),
  });
  if (!parsed.success) redirect(`/parent/children/${child.id}/journey?error=schedule#schedule`);
  const { error } = await supabase
    .from("child_journey_profiles")
    .upsert({ child_id: child.id, household_id: adult.householdId, ...parsed.data, updated_at: new Date().toISOString() }, { onConflict: "child_id" });
  if (error) redirect(`/parent/children/${child.id}/journey?error=schedule#schedule`);
  revalidatePath(`/parent/children/${child.id}/journey`);
  redirect(`/parent/children/${child.id}/journey?saved=schedule#schedule`);
}

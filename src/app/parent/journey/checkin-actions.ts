"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireParent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { validGoals } from "@/lib/journey/questions";
import { loadQuestionnaire } from "@/lib/journey/server";
import { GOAL_PROGRESS, PACE, difficultyFor, type Pace } from "@/lib/journey/checkin";
import { currentGoals } from "@/lib/journey/checkin-server";
import { finishJourney } from "./actions";

const uuid = z.string().uuid();

async function ownChild(childId: string) {
  const adult = await requireParent();
  const supabase = await createClient();
  const { data: child } = await supabase
    .from("child_profiles")
    .select("id, nickname, difficulty")
    .eq("id", uuid.parse(childId))
    .eq("household_id", adult.householdId)
    .maybeSingle();
  if (!child) redirect("/parent");
  return { adult, supabase, child };
}

/** Saves a monthly check-in. It never changes the plan by itself. */
export async function saveCheckIn(form: FormData) {
  const { adult, supabase, child } = await ownChild(String(form.get("childId")));
  const back = `/parent/children/${child.id}/journey/check-in`;
  const [{ plan, goals: oldGoals }, questionnaire] = await Promise.all([currentGoals(supabase, child.id), loadQuestionnaire(supabase)]);
  if (!plan || !questionnaire) redirect(`/parent/children/${child.id}/journey`);
  const levels = new Set<string>(GOAL_PROGRESS.map((p) => p.value));
  const progress: Record<string, string> = {};
  for (const g of oldGoals) {
    const v = String(form.get(`progress-${g}`) ?? "");
    if (levels.has(v)) progress[g] = v;
  }
  const pace = z.enum(PACE.map((p) => p.value) as [Pace, ...Pace[]]).safeParse(form.get("pace"));
  const newGoals = validGoals(questionnaire.bank, form.getAll("goals").map(String));
  if (!pace.success || newGoals.length === 0) redirect(`${back}?error=${newGoals.length === 0 ? "goals" : "pace"}`);
  const text = (k: string) => String(form.get(k) ?? "").trim().slice(0, 500) || null;
  const { data, error } = await supabase
    .from("parent_checkins")
    .insert({
      household_id: adult.householdId,
      child_id: child.id,
      plan_id: plan.id,
      old_goals: oldGoals,
      new_goals: newGoals,
      goal_progress: progress,
      pace: pace.data,
      wins: text("wins"),
      notes: text("notes"),
    })
    .select("id")
    .single();
  if (error || !data) redirect(`${back}?error=save`);
  revalidatePath(`/parent/children/${child.id}/journey`);
  redirect(`${back}/${data.id}`);
}

/**
 * Builds a new draft plan from a check-in: the last onboarding answers with the
 * new goals (and, if the parent ticks it, an easier or harder difficulty). The
 * current plan stays until the parent approves the draft.
 */
export async function updatePlanFromCheckIn(form: FormData) {
  const { adult, supabase, child } = await ownChild(String(form.get("childId")));
  const checkinId = uuid.parse(String(form.get("checkinId")));
  const { data: checkin } = await supabase.from("parent_checkins").select("id, new_goals, pace, plan_updated_at").eq("id", checkinId).eq("child_id", child.id).maybeSingle();
  if (!checkin) redirect(`/parent/children/${child.id}/journey`);
  const [{ data: last }, { data: version }] = await Promise.all([
    supabase.from("onboarding_sessions").select("id").eq("child_id", child.id).eq("status", "completed").order("completed_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("onboarding_versions").select("id").eq("status", "published").maybeSingle(),
  ]);
  if (!last || !version) redirect(`/parent/children/${child.id}/journey/check-in/${checkin.id}?error=plan`);

  await supabase.from("onboarding_sessions").update({ status: "abandoned" }).eq("child_id", child.id).eq("status", "in_progress");
  const { data: session } = await supabase
    .from("onboarding_sessions")
    .insert({ household_id: adult.householdId, child_id: child.id, version_id: version.id, started_by: adult.id, current_step: "review" })
    .select("id")
    .single();
  if (!session) redirect(`/parent/children/${child.id}/journey/check-in/${checkin.id}?error=plan`);
  const { data: old } = await supabase.from("assessment_responses").select("question_key, value, accommodated, more_practice").eq("session_id", last.id);
  const difficulty = form.get("adjust") === "on" ? difficultyFor(child.difficulty as "easier" | "matched" | "challenging", checkin.pace as Pace) : null;
  const rows = (old ?? [])
    .filter((r) => r.question_key !== "goals" && !(difficulty && r.question_key === "difficulty"))
    .map((r) => ({ ...r, session_id: session.id, household_id: adult.householdId, child_id: child.id, answered_by: adult.id }));
  rows.push({ question_key: "goals", value: checkin.new_goals, accommodated: false, more_practice: false, session_id: session.id, household_id: adult.householdId, child_id: child.id, answered_by: adult.id });
  if (difficulty) {
    rows.push({ question_key: "difficulty", value: difficulty, accommodated: false, more_practice: false, session_id: session.id, household_id: adult.householdId, child_id: child.id, answered_by: adult.id });
    await supabase.from("child_profiles").update({ difficulty }).eq("id", child.id).eq("household_id", adult.householdId);
  }
  await supabase.from("assessment_responses").insert(rows);
  const result = await finishJourney(child.id);
  if (!result.ok) redirect(`/parent/children/${child.id}/journey/check-in/${checkin.id}?error=plan`);
  await supabase.from("parent_checkins").update({ plan_updated_at: new Date().toISOString() }).eq("id", checkin.id);
  redirect(`/parent/journey/${child.id}/plan?from=check-in`);
}


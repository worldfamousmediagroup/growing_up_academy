"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireParent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { applyPreset, PRESETS, profileFromForm, readHowDone, readProfile, SUPPORT_LEVELS, type Preset } from "@/lib/learning-profile";

/**
 * Parent controls for a child's learning profile, support levels and goals.
 * Row-level security limits every write to the parent's own household; the
 * child id is still checked here so a wrong id fails clearly.
 */

const UUID = /^[0-9a-f-]{36}$/i;

async function ownChild(childId: string) {
  const adult = await requireParent();
  if (!UUID.test(childId)) redirect("/parent");
  const supabase = await createClient();
  const { data: child } = await supabase.from("child_profiles").select("id, household_id").eq("id", childId).eq("household_id", adult.householdId).maybeSingle();
  if (!child) redirect("/parent");
  return { adult, supabase, child };
}

const page = (childId: string, note: string) => `/parent/children/${childId}/learning?${note}`;

export async function saveLearningProfile(form: FormData) {
  const childId = String(form.get("childId") ?? "");
  const { supabase, child } = await ownChild(childId);
  const profile = profileFromForm(form);
  const { error } = await supabase.from("learning_profiles").upsert({ child_id: child.id, household_id: child.household_id, ...profile });
  if (error) redirect(page(childId, "error=save"));
  await supabase.rpc("log_audit", { p_action: "learning_profile.saved", p_target_type: "child", p_target_id: child.id });
  revalidatePath(`/parent/children/${childId}/learning`);
  redirect(page(childId, "saved=settings#settings"));
}

export async function chooseLearningPreset(form: FormData) {
  const childId = String(form.get("childId") ?? "");
  const preset = String(form.get("preset") ?? "");
  if (!(PRESETS as readonly string[]).includes(preset)) redirect(page(childId, "error=preset"));
  const { supabase, child } = await ownChild(childId);
  const { data: row } = await supabase.from("learning_profiles").select("*").eq("child_id", child.id).maybeSingle();
  const profile = applyPreset(readProfile(row), preset as Preset);
  const { error } = await supabase.from("learning_profiles").upsert({ child_id: child.id, household_id: child.household_id, ...profile });
  if (error) redirect(page(childId, "error=save"));
  await supabase.rpc("log_audit", { p_action: "learning_profile.preset", p_target_type: "child", p_target_id: child.id, p_details: { preset } });
  revalidatePath(`/parent/children/${childId}/learning`);
  redirect(page(childId, "saved=preset#settings"));
}

export async function resetLearningProfile(form: FormData) {
  const childId = String(form.get("childId") ?? "");
  const { supabase, child } = await ownChild(childId);
  await supabase.from("learning_profiles").delete().eq("child_id", child.id);
  revalidatePath(`/parent/children/${childId}/learning`);
  redirect(page(childId, "saved=reset#settings"));
}

export async function saveSupportLevels(form: FormData) {
  const childId = String(form.get("childId") ?? "");
  const { supabase, child } = await ownChild(childId);
  const { data: programs } = await supabase.from("programs").select("id").neq("release_state", "hidden");
  const rows: { child_id: string; household_id: string; program_id: string; level: string }[] = [];
  const cleared: string[] = [];
  for (const p of programs ?? []) {
    const level = String(form.get(`level-${p.id}`) ?? "");
    if ((SUPPORT_LEVELS as readonly string[]).includes(level)) rows.push({ child_id: child.id, household_id: child.household_id, program_id: p.id, level });
    else cleared.push(p.id);
  }
  if (rows.length) {
    const { error } = await supabase.from("support_levels").upsert(rows);
    if (error) redirect(page(childId, "error=save"));
  }
  if (cleared.length) await supabase.from("support_levels").delete().eq("child_id", child.id).in("program_id", cleared);
  revalidatePath(`/parent/children/${childId}/learning`);
  redirect(page(childId, "saved=support#support"));
}

export async function addLearningGoal(form: FormData) {
  const childId = String(form.get("childId") ?? "");
  const title = String(form.get("title") ?? "").trim().replace(/\s+/g, " ");
  if (title.length < 3 || title.length > 140) redirect(page(childId, "error=goal#goals"));
  const { supabase, child } = await ownChild(childId);
  const programId = String(form.get("programId") ?? "");
  const { error } = await supabase.from("learning_goals").insert({
    child_id: child.id,
    household_id: child.household_id,
    title,
    program_id: UUID.test(programId) ? programId : null,
    source: "parent",
  });
  if (error) redirect(page(childId, "error=goal-limit#goals"));
  revalidatePath(`/parent/children/${childId}/learning`);
  redirect(page(childId, "saved=goal#goals"));
}

export async function updateLearningGoal(form: FormData) {
  const childId = String(form.get("childId") ?? "");
  const goalId = String(form.get("goalId") ?? "");
  const action = String(form.get("do") ?? "");
  if (!UUID.test(goalId)) redirect(page(childId, "error=goal#goals"));
  const { supabase, child } = await ownChild(childId);
  const goals = supabase.from("learning_goals");
  if (action === "delete") await goals.delete().eq("id", goalId).eq("child_id", child.id);
  else if (action === "achieved") await goals.update({ status: "achieved", achieved_at: new Date().toISOString() }).eq("id", goalId).eq("child_id", child.id);
  else if (action === "paused" || action === "active") await goals.update({ status: action, achieved_at: null }).eq("id", goalId).eq("child_id", child.id);
  revalidatePath(`/parent/children/${childId}/learning`);
  redirect(page(childId, "saved=goal#goals"));
}

/**
 * Goal milestones: small steps toward one goal. Only a grown-up marks a step
 * reached, and may note how it was done. Any help still counts.
 */
export async function addGoalMilestone(form: FormData) {
  const childId = String(form.get("childId") ?? "");
  const goalId = String(form.get("goalId") ?? "");
  const title = String(form.get("title") ?? "").trim().replace(/\s+/g, " ");
  if (!UUID.test(goalId) || title.length < 2 || title.length > 100) redirect(page(childId, "error=milestone#goals"));
  const { supabase, child } = await ownChild(childId);
  const { count } = await supabase.from("goal_milestones").select("id", { count: "exact", head: true }).eq("goal_id", goalId);
  const { error } = await supabase.from("goal_milestones").insert({
    goal_id: goalId, child_id: child.id, household_id: child.household_id, title, sort_order: count ?? 0,
  });
  if (error) redirect(page(childId, "error=milestone-limit#goals"));
  revalidatePath(`/parent/children/${childId}/learning`);
  redirect(page(childId, "saved=milestone#goals"));
}

export async function updateGoalMilestone(form: FormData) {
  const childId = String(form.get("childId") ?? "");
  const milestoneId = String(form.get("milestoneId") ?? "");
  const action = String(form.get("do") ?? "");
  if (!UUID.test(milestoneId)) redirect(page(childId, "error=milestone#goals"));
  const { supabase, child } = await ownChild(childId);
  const rows = supabase.from("goal_milestones");
  if (action === "reached") {
    await rows.update({ reached_at: new Date().toISOString(), how_done: readHowDone(form.getAll("how_done")) }).eq("id", milestoneId).eq("child_id", child.id);
  } else if (action === "not-yet") {
    await rows.update({ reached_at: null, how_done: [] }).eq("id", milestoneId).eq("child_id", child.id);
  } else if (action === "delete") {
    await rows.delete().eq("id", milestoneId).eq("child_id", child.id);
  } else if (action === "up" || action === "down") {
    const { data: me } = await supabase.from("goal_milestones").select("goal_id").eq("id", milestoneId).eq("child_id", child.id).maybeSingle();
    if (me) {
      const { data: all } = await supabase.from("goal_milestones").select("id").eq("goal_id", me.goal_id).order("sort_order").order("created_at");
      const ids = (all ?? []).map((r) => r.id);
      const i = ids.indexOf(milestoneId);
      const j = action === "up" ? i - 1 : i + 1;
      if (i >= 0 && j >= 0 && j < ids.length) {
        [ids[i], ids[j]] = [ids[j], ids[i]];
        await Promise.all(ids.map((id, k) => supabase.from("goal_milestones").update({ sort_order: k }).eq("id", id).eq("child_id", child.id)));
      }
    }
  }
  revalidatePath(`/parent/children/${childId}/learning`);
  redirect(page(childId, "saved=milestone#goals"));
}

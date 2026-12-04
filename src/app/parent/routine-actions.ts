"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireParent } from "@/lib/auth";
import { routineFromForm, templateBySlug } from "@/lib/routines";
import { createClient } from "@/lib/supabase/server";

/**
 * Parent controls for visual routines, First–Then boards and picked social
 * stories. Row-level security limits every write to the parent's household;
 * ids are still checked here so a wrong id fails clearly.
 */

const UUID = /^[0-9a-f-]{36}$/i;

async function ownChild(childId: string) {
  const adult = await requireParent();
  if (!UUID.test(childId)) redirect("/parent");
  const supabase = await createClient();
  const { data: child } = await supabase.from("child_profiles").select("id, household_id").eq("id", childId).eq("household_id", adult.householdId).maybeSingle();
  if (!child) redirect("/parent");
  return { supabase, child };
}

const page = (childId: string, note: string) => `/parent/children/${childId}/routines?${note}`;

/** Copies a template into a new routine the parent can then edit. */
export async function addRoutineFromTemplate(form: FormData) {
  const childId = String(form.get("childId") ?? "");
  const { supabase, child } = await ownChild(childId);
  const t = templateBySlug(String(form.get("template") ?? ""));
  if (!t) redirect(page(childId, "error=template"));
  const { data, error } = await supabase
    .from("routines")
    .insert({ household_id: child.household_id, child_id: child.id, kind: t.kind, title: t.title, steps: t.steps, template: t.slug })
    .select("id")
    .single();
  if (error || !data) redirect(page(childId, "error=limit"));
  revalidatePath(`/parent/children/${childId}/routines`);
  redirect(`/parent/children/${childId}/routines/${data.id}?saved=created`);
}

export async function saveRoutine(form: FormData) {
  const childId = String(form.get("childId") ?? "");
  const routineId = String(form.get("routineId") ?? "");
  const { supabase, child } = await ownChild(childId);
  const parsed = routineFromForm(form);
  const back = routineId ? `/parent/children/${childId}/routines/${routineId}` : `/parent/children/${childId}/routines/new`;
  if (!parsed.success) redirect(`${back}?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Please check the routine.")}`);
  const row = { ...parsed.data, household_id: child.household_id, child_id: child.id };
  if (routineId) {
    if (!UUID.test(routineId)) redirect(page(childId, "error=save"));
    const { error } = await supabase.from("routines").update(row).eq("id", routineId).eq("child_id", child.id);
    if (error) redirect(`${back}?error=${encodeURIComponent("We could not save that. Please try again.")}`);
    // Changing the steps clears today's ticks so they never point at the wrong step.
    await supabase.from("routine_checks").delete().eq("routine_id", routineId);
  } else {
    const { error } = await supabase.from("routines").insert(row);
    if (error) redirect(page(childId, "error=limit"));
  }
  revalidatePath(`/parent/children/${childId}/routines`);
  redirect(page(childId, "saved=routine"));
}

export async function setRoutineActive(form: FormData) {
  const childId = String(form.get("childId") ?? "");
  const { supabase, child } = await ownChild(childId);
  await supabase.from("routines").update({ is_active: form.get("active") === "true" }).eq("id", String(form.get("routineId"))).eq("child_id", child.id);
  revalidatePath(`/parent/children/${childId}/routines`);
  redirect(page(childId, "saved=routine"));
}

export async function deleteRoutine(form: FormData) {
  const childId = String(form.get("childId") ?? "");
  const { supabase, child } = await ownChild(childId);
  await supabase.from("routines").delete().eq("id", String(form.get("routineId"))).eq("child_id", child.id);
  revalidatePath(`/parent/children/${childId}/routines`);
  redirect(page(childId, "saved=deleted"));
}

/** Pick a social story for something coming up, with an optional short note. */
export async function pickStory(form: FormData) {
  const childId = String(form.get("childId") ?? "");
  const lessonId = String(form.get("lessonId") ?? "");
  const { supabase, child } = await ownChild(childId);
  if (!UUID.test(lessonId)) redirect(page(childId, "error=story"));
  const note = String(form.get("note") ?? "").trim().slice(0, 80) || null;
  const { error } = await supabase.from("story_picks").upsert({ child_id: child.id, household_id: child.household_id, lesson_id: lessonId, note });
  if (error) redirect(page(childId, "error=story"));
  revalidatePath(`/parent/children/${childId}/routines`);
  redirect(page(childId, "saved=story#stories"));
}

export async function unpickStory(form: FormData) {
  const childId = String(form.get("childId") ?? "");
  const { supabase, child } = await ownChild(childId);
  await supabase.from("story_picks").delete().eq("child_id", child.id).eq("lesson_id", String(form.get("lessonId")));
  revalidatePath(`/parent/children/${childId}/routines`);
  redirect(page(childId, "saved=story#stories"));
}

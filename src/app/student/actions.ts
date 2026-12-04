"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getActiveChild, requireChild } from "@/lib/auth";
import { CHILD_COOKIE } from "@/lib/child-session";
import { createClient } from "@/lib/supabase/server";

/**
 * Child actions. They act through the parent's session on this device, so the
 * server limits what a child may do: record progress and send a challenge for
 * review. Approving is never possible from here.
 */

export async function completeLesson(form: FormData) {
  const { child } = await requireChild();
  const lessonId = String(form.get("lessonId"));
  const supabase = await createClient();
  await supabase.from("lesson_progress").upsert({
    child_id: child.id,
    lesson_id: lessonId,
    household_id: child.household_id,
    status: "completed",
    completed_at: new Date().toISOString(),
  });
  revalidatePath("/student", "layout");
  redirect(`/student/lesson/${lessonId}?done=1`);
}

export async function startAchievement(form: FormData) {
  const { child } = await requireChild();
  const supabase = await createClient();
  await supabase.from("achievement_submissions").upsert(
    { child_id: child.id, household_id: child.household_id, achievement_id: String(form.get("achievementId")), status: "in_progress" },
    { onConflict: "child_id,achievement_id", ignoreDuplicates: true },
  );
  revalidatePath("/student/achievements");
}

export async function sendForReview(form: FormData) {
  const { child } = await requireChild();
  const reflection = String(form.get("reflection") ?? "").trim().slice(0, 500);
  const supabase = await createClient();
  await supabase
    .from("achievement_submissions")
    .update({ status: "ready_for_review", child_reflection: reflection || null })
    .eq("id", String(form.get("id")))
    .eq("child_id", child.id)
    .in("status", ["not_started", "in_progress", "more_practice"]);
  revalidatePath("/student/achievements");
}

export type ExitState = { message: string };

/** Leaving child mode requires the parent's password. */
export async function exitChildMode(_prev: ExitState, form: FormData): Promise<ExitState> {
  const active = await getActiveChild();
  if (!active) {
    (await cookies()).delete(CHILD_COOKIE);
    redirect("/parent");
  }
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: active.adult.email, password: String(form.get("password") ?? "") });
  if (error) return { message: "That password is not right. Please ask your grown-up." };
  (await cookies()).delete(CHILD_COOKIE);
  redirect("/parent");
}

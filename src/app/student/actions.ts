"use server";

import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getChildToken, requireChild } from "@/lib/auth";
import { CHILD_COOKIE } from "@/lib/child-session";
import { parseSimState } from "@/lib/money-sim";
import { parseQuiz } from "@/lib/storybook";
import { RATE_LIMITED_MESSAGE, allow } from "@/lib/rate-limit";
import { createClient, createPublicClient, createServiceClient } from "@/lib/supabase/server";

/**
 * Child actions. They run on the child session token alone, through database
 * functions that can record progress and send a challenge for review, and
 * nothing more. Approving is never possible from here.
 */

export async function completeLesson(form: FormData) {
  const { token } = await requireChild();
  const lessonId = String(form.get("lessonId"));
  if (!uuid.test(lessonId)) return;
  const supabase = createPublicClient();
  // Every lesson ends with its quiz: it counts as finished once each question has been answered right.
  const [{ data: activities }, { data: results }] = await Promise.all([
    supabase.from("activities").select("id, type, title, prompt, config, is_sample").eq("lesson_id", lessonId),
    supabase.rpc("child_activity_results", { token }),
  ]);
  const solved = new Set(((results ?? []) as { activity_id: string; solved: boolean }[]).filter((r) => r.solved).map((r) => r.activity_id));
  if ((activities ?? []).map(parseQuiz).some((a) => a !== null && !solved.has(a.id))) redirect(`/student/lesson/${lessonId}?quiz=1`);
  await supabase.rpc("child_mark_lesson", { token, lesson: lessonId, finished: true });
  revalidatePath("/student", "layout");
  redirect(`/student/lesson/${lessonId}?done=1`);
}

/** "How did it feel?" after a lesson. Only the parent's Growth Journey tab uses it. */
export async function rateLesson(form: FormData) {
  const { token } = await requireChild();
  const lessonId = String(form.get("lessonId"));
  const feeling = String(form.get("feeling"));
  if (["too_easy", "just_right", "too_hard"].includes(feeling)) {
    await createPublicClient().rpc("child_lesson_feeling", { token, lesson: lessonId, feeling });
  }
  redirect(`/student/lesson/${lessonId}?done=1&felt=1`);
}

export async function startAchievement(form: FormData) {
  const { token } = await requireChild();
  await createPublicClient().rpc("child_start_achievement", { token, achievement: String(form.get("achievementId")) });
  revalidatePath("/student/achievements");
}

export async function sendForReview(form: FormData) {
  const { token } = await requireChild();
  const reflection = String(form.get("reflection") ?? "").slice(0, 500);
  await createPublicClient().rpc("child_send_for_review", { token, submission: String(form.get("id")), reflection });
  revalidatePath("/student/achievements");
}

export type ExitState = { message: string };

/**
 * Leaving child mode requires the password of the grown-up who opened it.
 * Their email is looked up on the server; the device never holds it.
 */
export async function exitChildMode(_prev: ExitState, form: FormData): Promise<ExitState> {
  const token = await getChildToken();
  const store = await cookies();
  if (!token) {
    store.delete(CHILD_COOKIE);
    redirect("/sign-in");
  }
  if (!(await allow(["childExitDevice", token]))) return { message: RATE_LIMITED_MESSAGE };

  const service = createServiceClient();
  const { data: session } = await service
    .from("child_device_sessions")
    .select("opened_by")
    .eq("token_hash", createHash("sha256").update(token).digest("hex"))
    .maybeSingle();
  const opener = session?.opened_by ? (await service.auth.admin.getUserById(session.opened_by)).data.user : null;
  if (!opener?.email) {
    // The grown-up's account is gone or the session is unknown: end child mode.
    await createPublicClient().rpc("child_session_close", { token });
    store.delete(CHILD_COOKIE);
    redirect("/sign-in");
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email: opener.email, password: String(form.get("password") ?? "") });
  if (error) return { message: "That password is not right. Please ask your grown-up." };
  await createPublicClient().rpc("child_session_close", { token });
  store.delete(CHILD_COOKIE);
  redirect("/parent");
}

const uuid = /^[0-9a-f-]{36}$/i;

/** Saves the reading position in a book. Called by the reader after each page turn. */
export async function saveReading(bookId: string, page: number, total: number, finished: boolean) {
  const { token } = await requireChild();
  if (!uuid.test(bookId) || !Number.isInteger(page) || !Number.isInteger(total)) return false;
  const { data } = await createPublicClient().rpc("child_save_reading", { token, book: bookId, page, total, finished: finished === true });
  return data === true;
}

/** Records one try at a quiz game. */
export async function recordActivity(activityId: string, solved: boolean) {
  const { token } = await requireChild();
  if (!uuid.test(activityId)) return false;
  const { data } = await createPublicClient().rpc("child_record_activity", { token, activity: activityId, solved: solved === true });
  return data === true;
}

/** Saves the Money Lab simulator (pretend coins). The database checks shape, bounds and access again. */
export async function saveMoney(state: unknown) {
  const { token } = await requireChild();
  const parsed = parseSimState(state);
  const { data } = await createPublicClient().rpc("child_money_save", { token, state: parsed });
  return data === true;
}

// ---------------------------------------------------------------- Routines

const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Today's routines for the device's own date (so a routine resets at the family's midnight). */
export async function loadRoutines(day: string) {
  const { token } = await requireChild();
  if (!DAY.test(day)) return [];
  const { readChildRoutines } = await import("@/lib/routines");
  const { data } = await createPublicClient().rpc("child_routines", { token, day });
  return readChildRoutines(data);
}

export async function checkRoutineStep(routineId: string, day: string, step: number, done: boolean) {
  const { token } = await requireChild();
  if (!DAY.test(day) || !/^[0-9a-f-]{36}$/i.test(routineId) || !Number.isInteger(step)) return false;
  const { data } = await createPublicClient().rpc("child_check_routine_step", { token, routine: routineId, day, step, done });
  return data === true;
}

/** Ends the first-visit welcome, saves any favorite interests, and opens the chosen first activity. */
export async function finishWelcome(form: FormData) {
  const { token } = await requireChild();
  const picks = form.getAll("favorite").map(String).filter((v) => /^[a-z0-9-]{1,40}$/.test(v)).slice(0, 10);
  await createPublicClient().rpc("child_finish_welcome", { token, picks });
  revalidatePath("/student", "layout");
  const next = String(form.get("next") ?? "/student");
  // Only places inside the student area.
  redirect(/^\/student(\/[a-z0-9-]+)*(\/[0-9a-f-]{36})?$/.test(next) ? next : "/student");
}

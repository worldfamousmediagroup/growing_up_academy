import { NextResponse } from "next/server";
import { getAdult } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** Everything we hold about the family, as JSON. Read with the parent's own session, so RLS scopes it. */
export async function GET() {
  const adult = await getAdult();
  if (!adult) return NextResponse.json({ error: "sign in required" }, { status: 401 });
  const supabase = await createClient();
  const h = adult.householdId;
  const tables = [
    ["household", supabase.from("households").select("id, name, created_at").eq("id", h)],
    ["adult_profile", supabase.from("adult_profiles").select("display_name, created_at").eq("user_id", adult.id)],
    ["consent_records", supabase.from("consent_records").select("notice_version, method, signer_name, granted_at, revoked_at").eq("household_id", h)],
    ["children", supabase.from("child_profiles").select("id, nickname, birth_year, avatar, interests, preferred_language, difficulty, created_at").eq("household_id", h)],
    ["lesson_progress", supabase.from("lesson_progress").select("child_id, lesson_id, status, started_at, completed_at").eq("household_id", h)],
    ["achievement_submissions", supabase.from("achievement_submissions").select("child_id, achievement_id, status, child_reflection, parent_feedback, completed_on, created_at").eq("household_id", h)],
    ["achievement_checkins", supabase.from("achievement_checkins").select("submission_id, day, note").eq("household_id", h)],
    ["badge_awards", supabase.from("badge_awards").select("child_id, badge_id, awarded_at").eq("household_id", h)],
    ["level_awards", supabase.from("level_awards").select("child_id, level_id, awarded_at").eq("household_id", h)],
    ["certificates", supabase.from("certificates").select("child_id, kind, title, issued_at").eq("household_id", h)],
    ["learning_profiles", supabase.from("learning_profiles").select("*").eq("household_id", h)],
    ["support_levels", supabase.from("support_levels").select("child_id, program_id, level, updated_at").eq("household_id", h)],
    ["routines", supabase.from("routines").select("child_id, kind, title, steps, read_aloud, minutes_per_step, is_active, created_at").eq("household_id", h)],
    ["routine_checks", supabase.from("routine_checks").select("routine_id, child_id, day, step, checked_at").eq("household_id", h)],
    ["story_picks", supabase.from("story_picks").select("child_id, lesson_id, note, created_at").eq("household_id", h)],
    ["talk_boards", supabase.from("talk_boards").select("child_id, title, cells, columns, read_aloud, is_active, created_at, updated_at").eq("household_id", h)],
    ["goal_milestones", supabase.from("goal_milestones").select("child_id, goal_id, title, reached_at, how_done, created_at").eq("household_id", h)],
    ["learning_goals", supabase.from("learning_goals").select("child_id, title, program_id, rank, source, status, achieved_at, created_at").eq("household_id", h)],
    ["family_events", supabase.from("family_events").select("title, starts_on, child_id, created_at").eq("household_id", h)],
    ["subscriptions", supabase.from("subscriptions").select("status, current_period_end, created_at").eq("household_id", h)],
    ["onboarding_sessions", supabase.from("onboarding_sessions").select("id, child_id, status, depth, current_step, started_at, completed_at").eq("household_id", h)],
    ["onboarding_answers", supabase.from("assessment_responses").select("session_id, child_id, question_key, value, accommodated, more_practice, updated_at").eq("household_id", h)],
    ["journey_profiles", supabase.from("child_journey_profiles").select("child_id, strengths, traits, environment, progress_hopes, days, minutes, times, involvement, updated_at").eq("household_id", h)],
    ["learning_plans", supabase.from("learning_plans").select("id, child_id, status, created_at, approved_at").eq("household_id", h)],
    ["learning_plan_items", supabase.from("learning_plan_items").select("plan_id, kind, item_key, title, horizon, reason, source, status").eq("household_id", h)],
    ["learning_milestones", supabase.from("learning_milestones").select("plan_id, goal, title, horizon, status, confirmed_at").eq("household_id", h)],
    ["notification_preferences", supabase.from("notification_preferences").select("approval_emails, weekly_report, product_news").eq("user_id", adult.id)],
  ] as const;
  const results = await Promise.all(tables.map(([, q]) => q));
  const data: Record<string, unknown> = { exported_at: new Date().toISOString(), email: adult.email };
  tables.forEach(([name], i) => (data[name] = results[i].data ?? []));
  await supabase.from("data_requests").insert({ household_id: h, requested_by: adult.id, kind: "export", status: "completed" });
  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "content-type": "application/json",
      "content-disposition": `attachment; filename="growing-up-academy-export.json"`,
      "cache-control": "no-store",
    },
  });
}

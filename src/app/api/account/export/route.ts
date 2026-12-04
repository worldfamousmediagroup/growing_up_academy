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
    ["children", supabase.from("child_profiles").select("id, nickname, birth_year, avatar, interests, created_at").eq("household_id", h)],
    ["lesson_progress", supabase.from("lesson_progress").select("child_id, lesson_id, status, started_at, completed_at").eq("household_id", h)],
    ["achievement_submissions", supabase.from("achievement_submissions").select("child_id, achievement_id, status, child_reflection, parent_feedback, completed_on, created_at").eq("household_id", h)],
    ["achievement_checkins", supabase.from("achievement_checkins").select("submission_id, day, note").eq("household_id", h)],
    ["badge_awards", supabase.from("badge_awards").select("child_id, badge_id, awarded_at").eq("household_id", h)],
    ["level_awards", supabase.from("level_awards").select("child_id, level_id, awarded_at").eq("household_id", h)],
    ["certificates", supabase.from("certificates").select("child_id, kind, title, issued_at").eq("household_id", h)],
    ["learning_profiles", supabase.from("learning_profiles").select("*").eq("household_id", h)],
    ["support_levels", supabase.from("support_levels").select("child_id, program_id, level, updated_at").eq("household_id", h)],
    ["learning_goals", supabase.from("learning_goals").select("child_id, title, program_id, rank, source, status, achieved_at, created_at").eq("household_id", h)],
    ["family_events", supabase.from("family_events").select("title, starts_on, child_id, created_at").eq("household_id", h)],
    ["subscriptions", supabase.from("subscriptions").select("status, current_period_end, created_at").eq("household_id", h)],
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

import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/** The goals of the child's current plan, from the onboarding it was built from. */
export async function currentGoals(supabase: SupabaseClient, childId: string) {
  const { data: plan } = await supabase
    .from("learning_plans")
    .select("id, session_id, approved_at")
    .eq("child_id", childId)
    .eq("status", "approved")
    .maybeSingle();
  if (!plan) return { plan: null, goals: [] as string[] };
  const { data: answer } = plan.session_id
    ? await supabase.from("assessment_responses").select("value").eq("session_id", plan.session_id).eq("question_key", "goals").maybeSingle()
    : { data: null };
  return { plan, goals: Array.isArray(answer?.value) ? (answer.value as string[]) : [] };
}


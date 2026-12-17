import "server-only";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";
import { periodStarts, type BudgetSettings, type Spent } from "./budget";
import { STUDIO_PAUSED } from "./constants";

/**
 * Every Studio page and action starts here: a two-step staff session with the
 * owner or producer role, and the animation_studio switch on.
 */
export async function requireStudio() {
  // Paused by Jay: the Studio is gone for everyone until STUDIO_PAUSED is false.
  if (STUDIO_PAUSED) notFound();
  const staff = await requireStaff(["producer"]);
  const { data: flag } = await staff.supabase.from("feature_flags").select("enabled").eq("key", "animation_studio").maybeSingle();
  if (flag?.enabled !== true) notFound();
  return { ...staff, isOwner: staff.roles.includes("owner") };
}

export type StudioDb = Awaited<ReturnType<typeof requireStudio>>["supabase"];

export async function loadBudget(db: StudioDb): Promise<BudgetSettings> {
  const { data } = await db.from("studio_budget_settings").select("*").maybeSingle();
  return {
    daily: data?.daily_cents ?? null,
    weekly: data?.weekly_cents ?? null,
    monthly: data?.monthly_cents ?? null,
    perEpisode: data?.per_episode_cents ?? null,
    perJob: data?.per_job_cents ?? null,
    askAbove: data?.ask_above_cents ?? null,
  };
}

/** Money already spent today, this week, this month (UTC) and, optionally, on one episode. */
export async function loadSpent(db: StudioDb, episodeId?: string | null, now = new Date()): Promise<Spent> {
  const { day, week, month } = periodStarts(now);
  const since = new Date(Math.min(week.getTime(), month.getTime())).toISOString();
  const { data } = await db.from("studio_cost_ledger").select("amount_cents, occurred_at, episode_id").gte("occurred_at", since);
  const rows = data ?? [];
  const sum = (from: Date) => rows.filter((r) => new Date(r.occurred_at) >= from).reduce((t, r) => t + r.amount_cents, 0);
  let episode: number | undefined;
  if (episodeId) {
    const { data: ep } = await db.from("studio_cost_ledger").select("amount_cents").eq("episode_id", episodeId);
    episode = (ep ?? []).reduce((t, r) => t + r.amount_cents, 0);
  }
  return { today: sum(day), week: sum(week), month: sum(month), episode };
}

export async function studioAudit(db: StudioDb, action: string, type: string, id: string, details: object = {}) {
  await db.rpc("log_audit", { p_action: action, p_target_type: type, p_target_id: id, p_details: details });
}

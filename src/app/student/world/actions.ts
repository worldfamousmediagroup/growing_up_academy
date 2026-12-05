"use server";

import { requireChild } from "@/lib/auth";
import { createPublicClient } from "@/lib/supabase/server";
import { answerJson, type StepAnswer } from "@/world/missions/schema";

/**
 * Academy World mission saves. The device sends the child's answer for one
 * step; the database checks it against the stored mission and keeps the
 * checkpoint. Nothing here can award anything directly.
 */

const SLUG = /^[a-z0-9-]{1,40}$/;

export type StepResult = { ok: boolean; correct?: boolean; next_step?: number; finished?: boolean; first_time?: boolean; reason?: string };

function cleanAnswer(a: StepAnswer): StepAnswer | null {
  if (a.kind === "none") return a;
  if (a.kind === "choice") return SLUG.test(a.choice) ? a : null;
  if (a.kind === "order") return Array.isArray(a.order) && a.order.length <= 10 && a.order.every((x) => SLUG.test(x)) ? a : null;
  if (a.kind === "basket") return Array.isArray(a.basket) && a.basket.length <= 12 && a.basket.every((x) => SLUG.test(x)) ? a : null;
  if (a.kind === "placements") {
    const entries = Object.entries(a.placements ?? {});
    return entries.length <= 10 && entries.every(([k, v]) => SLUG.test(k) && SLUG.test(v)) ? a : null;
  }
  return null;
}

export async function saveMissionStep(mission: string, step: string, answer: StepAnswer): Promise<StepResult> {
  const { token } = await requireChild();
  const clean = cleanAnswer(answer);
  if (!SLUG.test(mission) || !SLUG.test(step) || !clean) return { ok: false, reason: "input" };
  const { data, error } = await createPublicClient().rpc("child_mission_step", { token, mission, step_id: step, answer: answerJson(clean) });
  if (error || !data) return { ok: false, reason: "network" };
  return data as StepResult;
}

export async function restartMission(mission: string): Promise<boolean> {
  const { token } = await requireChild();
  if (!SLUG.test(mission)) return false;
  const { data } = await createPublicClient().rpc("child_mission_restart", { token, mission });
  return data === true;
}

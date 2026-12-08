import type { EpisodeStatus } from "./constants";

/**
 * Who may move an episode to a status. Mirrors the database trigger
 * studio_episode_guard: final approval and "ready to publish" are the owner's;
 * "published" is set only by the Publishing Center (Phase 9), never by hand.
 */
export function canSetEpisodeStatus(next: EpisodeStatus, current: EpisodeStatus, isOwner: boolean): { ok: true } | { ok: false; reason: string } {
  if (next === current) return { ok: true };
  if (next === "published") return { ok: false, reason: "Episodes are published from the Publishing Center after the owner approves." };
  if ((next === "final_approval" || next === "ready_to_publish") && !isOwner) return { ok: false, reason: "Only the owner gives final approval." };
  return { ok: true };
}

import seatAtTheTable from "./a-seat-at-the-table.json";
import groceryStoreChallenge from "./grocery-store-challenge.json";
import { mission, type Mission } from "./schema";

/** Every mission file, checked against the schema when the module loads. */
export const MISSIONS: Record<string, Mission> = Object.fromEntries(
  [seatAtTheTable, groceryStoreChallenge].map((raw) => {
    const m = mission.parse(raw);
    return [m.slug, m];
  }),
);

/** The adventures in the order Today's Adventures lists them: the free starter adventure first. */
export const MISSION_ORDER = ["a-seat-at-the-table", "grocery-store-challenge"];

/**
 * Where each adventure happens on the campus. `place` is the campus building
 * whose door leads in (the same door rules as the 2D campus); the starter
 * adventure is inside the Main Academy, which is always open.
 */
export const MISSION_DOORS: Record<string, { place: string | null; where: string }> = {
  "a-seat-at-the-table": { place: null, where: "Ms. Grace is waiting for you in the Charm School Restaurant, inside the Main Academy." },
  "grocery-store-challenge": { place: "money-lab", where: "Cameron is waiting for you in the Academy Market, inside the Money Lab." },
};

export function getMission(slug: string): Mission | null {
  return MISSIONS[slug] ?? null;
}

/** Where a child stands on each mission, from public.child_world. */
export type MissionProgress = { slug: string; version: number; next_step: number; times_completed: number; locked: boolean };

export type WorldState = { open: boolean; three_d: boolean; missions: MissionProgress[] };

export function readWorldState(raw: unknown): WorldState {
  const r = (raw ?? {}) as Partial<WorldState>;
  return {
    open: r.open === true,
    three_d: r.three_d === true,
    missions: Array.isArray(r.missions)
      ? r.missions.filter((m): m is MissionProgress => !!m && typeof m.slug === "string" && typeof m.next_step === "number")
      : [],
  };
}

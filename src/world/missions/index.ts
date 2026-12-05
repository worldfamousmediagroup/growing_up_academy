import seatAtTheTable from "./a-seat-at-the-table.json";
import { mission, type Mission } from "./schema";

/** Every mission file, checked against the schema when the module loads. */
export const MISSIONS: Record<string, Mission> = Object.fromEntries(
  [seatAtTheTable].map((raw) => {
    const m = mission.parse(raw);
    return [m.slug, m];
  }),
);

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

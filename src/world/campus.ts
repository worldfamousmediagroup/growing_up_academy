import { COURTYARD, spots } from "./scenes";

/**
 * A campus building as the 3D world shows it. The page works out `state` and
 * `message` with the same rules as the 2D campus (src/lib/campus-unlock.ts),
 * so a door that is closed in 2D is closed in 3D too, with the same words.
 */
export type CampusPlace = {
  slug: string;
  name: string;
  description: string;
  state: "open" | "locked" | "coming_later";
  /** Why it is closed, in words for a child. */
  message: string | null;
  /** Finishing a Charm School course opens it (so show the way to Charm School). */
  needsCharm: boolean;
  /** Where "Go inside" leads: the building's page in Classic Learning. */
  href: string;
};

/** The campus buildings that stand around the plaza, in the order of the ring. */
export const CAMPUS_SPOTS = spots(COURTYARD).filter((s) => s.kind === "place" && s.place);

/** Test fixture: every building, a few still closed, nothing read from a database. */
const DEMO_LOCKED = new Set(["trophy-room", "entrepreneur-center", "leadership-hall", "growth-tower", "safety-station"]);

export function demoCampus(): CampusPlace[] {
  return CAMPUS_SPOTS.map((s) => ({
    slug: s.place!,
    name: s.label,
    description: "Draft description for the test page.",
    state: DEMO_LOCKED.has(s.place!) ? "locked" : "open",
    message: DEMO_LOCKED.has(s.place!) ? "This building opens when you finish a Charm School course. You can do it!" : null,
    needsCharm: DEMO_LOCKED.has(s.place!),
    href: `/student/place/${s.place}`,
  }));
}

import "server-only";
import { createPublicClient } from "@/lib/supabase/server";

export type PlaceState = "open" | "coming_later" | "locked";

/**
 * Campus buildings and whether this child can enter. A premium program the
 * family has not unlocked shows as locked, with no price and no upgrade button.
 */
export async function getCampus(premium: boolean) {
  const supabase = createPublicClient();
  const { data: places } = await supabase
      .from("campus_locations")
      .select("slug, name, description, feature, map_x, map_y, icon, sort_order, program:programs(slug, name, release_state, requires_premium, accent_color)")
      .eq("is_visible", true)
      .order("sort_order");
  return (places ?? []).map((p) => {
    const program = p.program as unknown as { slug: string; name: string; release_state: string; requires_premium: boolean; accent_color: string } | null;
    let state: PlaceState = "open";
    if (program) {
      if (program.release_state !== "available") state = "coming_later";
      else if (program.requires_premium && !premium) state = "locked";
    }
    return { ...p, program, state };
  });
}

export type ChildLearning = {
  profile: import("@/lib/learning-profile").LearningProfile;
  support: Record<string, import("@/lib/learning-profile").SupportLevel>;
  goals: { id: string; title: string }[];
};

/** The child's learning profile, support levels and active goals, read with the child session token. */
export async function getChildLearning(token: string): Promise<ChildLearning> {
  const { readProfile, SUPPORT_LEVELS } = await import("@/lib/learning-profile");
  const { data } = await createPublicClient().rpc("child_learning_profile", { token });
  const raw = (data ?? {}) as { profile?: unknown; support?: Record<string, string>; goals?: { id: string; title: string }[] };
  const support: ChildLearning["support"] = {};
  for (const [slug, level] of Object.entries(raw.support ?? {})) {
    if ((SUPPORT_LEVELS as readonly string[]).includes(level)) support[slug] = level as ChildLearning["support"][string];
  }
  return { profile: readProfile(raw.profile), support, goals: Array.isArray(raw.goals) ? raw.goals.slice(0, 20) : [] };
}

export type EveryAbilityLesson = { id: string; title: string; summary: string; kind: string; minutes: number; open: boolean; isSample: boolean };
export type EveryAbilityProgram = {
  slug: string; name: string; summary: string; accent: string;
  courses: { id: string; title: string; summary: string; lessons: EveryAbilityLesson[] }[];
};

/**
 * Every Ability courses for the campus. The first lesson of each course is
 * free on every plan; the rest open with Premium. The database checks this
 * again when a lesson is opened.
 */
export async function getEveryAbility(premium: boolean): Promise<EveryAbilityProgram[]> {
  const { data } = await createPublicClient()
    .from("programs")
    .select("slug, name, summary, accent_color, requires_premium, sort_order, courses(id, title, summary, sort_order, lessons(id, title, summary, kind, estimated_minutes, sort_order, free_preview, is_sample))")
    .eq("collection", "every_ability")
    .eq("release_state", "available")
    .order("sort_order");
  type Row = {
    slug: string; name: string; summary: string; accent_color: string; requires_premium: boolean;
    courses: { id: string; title: string; summary: string; sort_order: number; lessons: { id: string; title: string; summary: string; kind: string; estimated_minutes: number; sort_order: number; free_preview: boolean; is_sample: boolean }[] }[];
  };
  return ((data ?? []) as unknown as Row[]).map((p) => ({
    slug: p.slug,
    name: p.name,
    summary: p.summary,
    accent: p.accent_color,
    courses: [...p.courses].sort((a, b) => a.sort_order - b.sort_order).map((c) => ({
      id: c.id,
      title: c.title,
      summary: c.summary,
      lessons: [...c.lessons].sort((a, b) => a.sort_order - b.sort_order).map((l) => ({
        id: l.id, title: l.title, summary: l.summary, kind: l.kind, minutes: l.estimated_minutes, isSample: l.is_sample,
        open: !p.requires_premium || premium || l.free_preview,
      })),
    })),
  }));
}

/** The child's approved Growth Journey plan, read with the child session token. Null when there is no approved plan. */
export async function getAdventure(token: string) {
  const { readAdventure } = await import("@/lib/journey/adventure");
  const { data } = await createPublicClient().rpc("child_adventure", { token });
  return readAdventure(data);
}

/** Academy World for this child: missions open (owner's flag), 3D allowed (family's choice), and mission progress. */
export async function getWorldState(token: string) {
  const { readWorldState } = await import("@/world/missions");
  const { data } = await createPublicClient().rpc("child_world", { token });
  return readWorldState(data);
}

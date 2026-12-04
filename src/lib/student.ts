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

/** The child's approved Growth Journey plan, read with the child session token. Null when there is no approved plan. */
export async function getAdventure(token: string) {
  const { readAdventure } = await import("@/lib/journey/adventure");
  const { data } = await createPublicClient().rpc("child_adventure", { token });
  return readAdventure(data);
}

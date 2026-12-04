import "server-only";
import { createClient } from "@/lib/supabase/server";

export type PlaceState = "open" | "coming_later" | "locked";

/**
 * Campus buildings and whether this child can enter. A premium program the
 * family has not unlocked shows as locked, with no price and no upgrade button.
 */
export async function getCampus(householdId: string) {
  const supabase = await createClient();
  const [{ data: places }, { data: premium }] = await Promise.all([
    supabase
      .from("campus_locations")
      .select("slug, name, description, feature, map_x, map_y, icon, sort_order, program:programs(slug, name, release_state, requires_premium, accent_color)")
      .eq("is_visible", true)
      .order("sort_order"),
    supabase.rpc("household_has_entitlement", { target: householdId, wanted: "premium_programs" }),
  ]);
  return (places ?? []).map((p) => {
    const program = p.program as unknown as { slug: string; name: string; release_state: string; requires_premium: boolean; accent_color: string } | null;
    let state: PlaceState = "open";
    // Graduation opens when a program's graduation ceremony is released.
    if (p.feature === "graduation") state = "coming_later";
    if (program) {
      if (program.release_state !== "available") state = "coming_later";
      else if (program.requires_premium && !premium) state = "locked";
    }
    return { ...p, program, state };
  });
}

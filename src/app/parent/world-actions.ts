"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireParent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

/** A grown-up turns the 3D Academy World on or off for one child. Missions still play as picture cards. */
export async function setWorldAllowed(form: FormData) {
  const adult = await requireParent();
  const childId = String(form.get("childId") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(childId)) redirect("/parent");
  const enabled = form.get("enabled") === "on";
  const supabase = await createClient();
  const { data: child } = await supabase.from("child_profiles").select("id, household_id").eq("id", childId).eq("household_id", adult.householdId).maybeSingle();
  if (!child) redirect("/parent");
  const { error } = await supabase
    .from("world_preferences")
    .upsert({ child_id: child.id, household_id: child.household_id, enabled, updated_by: adult.id }, { onConflict: "child_id" });
  revalidatePath(`/parent/children/${childId}/world`);
  redirect(`/parent/children/${childId}/world?${error ? "error=save" : "saved=1"}`);
}

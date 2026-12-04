import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { serverEnv } from "@/lib/env";
import { CHILD_COOKIE, decodeChildSession } from "@/lib/child-session";

export type StaffRole = "owner" | "content_editor" | "content_reviewer" | "support";

export type Adult = {
  id: string;
  email: string;
  displayName: string;
  householdId: string;
  householdRole: "owner" | "guardian";
};

/** The signed-in adult and their household, or null. Always verified with the auth server. */
export async function getAdult(): Promise<Adult | null> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) return null;
  const [{ data: profile }, { data: membership }] = await Promise.all([
    supabase.from("adult_profiles").select("display_name").eq("user_id", user.id).maybeSingle(),
    supabase.from("household_members").select("household_id, role").eq("user_id", user.id).limit(1).maybeSingle(),
  ]);
  if (!membership) return null;
  return {
    id: user.id,
    email: user.email ?? "",
    displayName: profile?.display_name ?? "Parent",
    householdId: membership.household_id,
    householdRole: membership.role,
  };
}

/** The child whose profile is open on this device, verified against the signed-in household. */
export async function getActiveChild() {
  const store = await cookies();
  await io(); // the session's age is checked against the current time

  const session = decodeChildSession(store.get(CHILD_COOKIE)?.value, serverEnv().childModeSecret);
  if (!session) return null;
  const adult = await getAdult();
  if (!adult || adult.householdId !== session.householdId) return null;
  const supabase = await createClient();
  const { data: child } = await supabase
    .from("child_profiles")
    .select("id, nickname, birth_year, avatar, interests, household_id, division:divisions(id, slug, name, tagline, theme)")
    .eq("id", session.childId)
    .maybeSingle();
  return child ? { adult, child } : null;
}

/** Parent area: requires a signed-in adult and that the device is not in child mode. */
export async function requireParent(): Promise<Adult> {
  const store = await cookies();
  await io();
  if (decodeChildSession(store.get(CHILD_COOKIE)?.value, serverEnv().childModeSecret)) redirect("/student");
  const adult = await getAdult();
  if (!adult) redirect("/sign-in");
  return adult;
}

/** Student area: requires an open child profile on this device. */
export async function requireChild() {
  const active = await getActiveChild();
  if (!active) redirect("/parent");
  return active;
}

/** Staff area: requires a staff role and a multi-factor (aal2) session. */
export async function requireStaff(allowed: StaffRole[] = ["owner", "content_editor", "content_reviewer", "support"]) {
  const adult = await requireParent();
  const supabase = await createClient();
  const { data: roles } = await supabase.rpc("my_staff_roles");
  const mine = (roles ?? []) as StaffRole[];
  if (mine.length === 0) redirect("/parent");
  const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aal?.currentLevel !== "aal2") redirect("/admin/mfa");
  if (!mine.includes("owner") && !mine.some((r) => allowed.includes(r))) redirect("/admin");
  return { adult, roles: mine, supabase };
}

export function hasRole(roles: StaffRole[], role: StaffRole) {
  return roles.includes("owner") || roles.includes(role);
}

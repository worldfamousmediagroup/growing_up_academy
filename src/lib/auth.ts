import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { createClient, createPublicClient } from "@/lib/supabase/server";
import { serverEnv } from "@/lib/env";
import { CHILD_COOKIE, decodeChildSession } from "@/lib/child-session";
import { STUDIO_PAUSED } from "@/lib/studio/constants";

export type StaffRole = "owner" | "content_editor" | "content_reviewer" | "support" | "producer";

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

export type ActiveChild = {
  id: string;
  nickname: string;
  avatar: unknown;
  interests: string[];
  division: { slug: string; name: string; tagline: string | null; theme: unknown } | null;
  premium: boolean;
};

/** The child session token on this device, if the cookie is genuine and not expired. */
export async function getChildToken(): Promise<string | null> {
  const store = await cookies();
  await io(); // the cookie's age is checked against the current time
  return decodeChildSession(store.get(CHILD_COOKIE)?.value, serverEnv().childModeSecret)?.token ?? null;
}

/**
 * The child whose profile is open on this device. Resolved by the database
 * from the child session token alone: no parent session is involved.
 */
export async function getActiveChild(): Promise<{ token: string; child: ActiveChild } | null> {
  const token = await getChildToken();
  if (!token) return null;
  const { data } = await createPublicClient().rpc("child_me", { token });
  return data ? { token, child: data as ActiveChild } : null;
}

/** Parent area: requires a signed-in adult and that the device is not in child mode. */
export async function requireParent(): Promise<Adult> {
  if (await getActiveChild()) redirect("/student");
  const adult = await getAdult();
  if (!adult) redirect("/sign-in");
  return adult;
}

/** Student area: requires an open child session on this device. */
export async function requireChild() {
  const active = await getActiveChild();
  // An ended or expired child session is cleared, then a grown-up signs in again.
  if (!active) redirect("/child-mode/ended");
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
  if (!mine.includes("owner") && !mine.some((r) => allowed.includes(r))) {
    // A producer works only in the Animation Studio; anywhere else sends them there.
    // While the Studio is paused, a producer-only account goes back to the parent area.
    redirect(mine.every((r) => r === "producer") ? (STUDIO_PAUSED ? "/parent" : "/admin/studio") : "/admin");
  }
  return { adult, roles: mine, supabase };
}

export function hasRole(roles: StaffRole[], role: StaffRole) {
  return roles.includes("owner") || roles.includes(role);
}

/** Ends this device's child session, if any, and clears its cookie. For actions only. */
export async function endChildSessionOnDevice() {
  const token = await getChildToken();
  if (token) await createPublicClient().rpc("child_session_close", { token });
  (await cookies()).delete(CHILD_COOKIE);
}

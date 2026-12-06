"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient, createPublicClient } from "@/lib/supabase/server";
import { serverEnv } from "@/lib/env";
import { CHILD_COOKIE, CHILD_SESSION_HOURS, encodeChildSession } from "@/lib/child-session";
import { FAMILY_COOKIE, kidCode, normalizeFamilyCode } from "@/lib/kid-pictures";
import { RATE_LIMITED_MESSAGE, allow, clientIp } from "@/lib/rate-limit";
import { getChildToken } from "@/lib/auth";

export type KidChild = { id: string; nickname: string; avatar: unknown };
export type FamilyState = { message: string; code?: string; children?: KidChild[] };

/** The kids of a family who can sign in on their own (nickname and avatar only). */
export async function lookUpFamily(code: string): Promise<KidChild[]> {
  const { data } = await createPublicClient().rpc("kid_family_children", { code });
  return (data ?? []) as KidChild[];
}

/** Step 1: the family code. */
export async function findFamily(_prev: FamilyState, form: FormData): Promise<FamilyState> {
  const code = normalizeFamilyCode(String(form.get("code") ?? ""));
  if (!code) return { message: "Family codes look like SUNNY-4821. Ask your grown-up for yours." };
  if (!(await allow(["kidFamilyIp", await clientIp()]))) return { message: RATE_LIMITED_MESSAGE };
  const children = await lookUpFamily(code);
  if (children.length === 0) return { message: "We couldn't find that family code, or kid sign-in isn't turned on yet. Ask your grown-up." };
  return { message: "", code, children };
}

export type KidSignInState = { message: string; locked?: boolean };

/** Step 3: the picture code. Opens the same restricted child session as child mode. */
export async function kidSignIn(_prev: KidSignInState, form: FormData): Promise<KidSignInState> {
  const code = normalizeFamilyCode(String(form.get("code") ?? ""));
  const child = String(form.get("childId") ?? "");
  const pictures = kidCode(String(form.get("pictures") ?? "").split("-").filter(Boolean));
  if (!code || !/^[0-9a-f-]{36}$/i.test(child) || !pictures) return { message: "Tap 4 pictures." };
  if (!(await allow(["kidSignInIp", await clientIp()]))) return { message: RATE_LIMITED_MESSAGE };

  const { data } = await createPublicClient().rpc("kid_sign_in", { code, child, pictures });
  const result = (data ?? {}) as { token?: string; error?: string };
  if (result.error === "locked") return { message: "Too many tries. Take a break and try again in 15 minutes, or ask your grown-up.", locked: true };
  if (result.error === "wrong") return { message: "Those aren't your pictures. Try again!" };
  if (!result.token) return { message: "Kid sign-in isn't available right now. Ask your grown-up." };

  // A kid's session never shares the device with a grown-up's sign-in.
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  const store = await cookies();
  for (const { name } of store.getAll()) if (name.startsWith("sb-")) store.delete(name);
  store.set(CHILD_COOKIE, encodeChildSession({ token: result.token, issuedAt: Date.now() }, serverEnv().childModeSecret), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: CHILD_SESSION_HOURS * 3600,
  });
  redirect("/student");
}

/** Forget the family code on this device. */
export async function forgetFamily() {
  (await cookies()).delete(FAMILY_COOKIE);
  redirect("/kids");
}

/**
 * "Switch kid": a session the child opened themselves can be ended by the
 * child. Sessions a parent opened still need the parent's password.
 */
export async function switchKid() {
  const token = await getChildToken();
  if (token) {
    const { data: via } = await createPublicClient().rpc("child_session_via", { token });
    if (via !== "kid") redirect("/student/grown-up");
    await createPublicClient().rpc("child_session_close", { token });
  }
  (await cookies()).delete(CHILD_COOKIE);
  redirect("/kids");
}

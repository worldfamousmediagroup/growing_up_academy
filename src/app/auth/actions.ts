"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { publicEnv } from "@/lib/env";
import { endChildSessionOnDevice } from "@/lib/auth";
import { RATE_LIMITED_MESSAGE, allow, clientIp } from "@/lib/rate-limit";

export type FormState = { ok?: boolean; message: string; errors?: Record<string, string>; values?: Record<string, string> };

function fieldErrors(error: z.ZodError) {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) errors[String(issue.path[0])] ??= issue.message;
  return errors;
}

/** Only same-site relative paths, so a sign-in link cannot send a parent elsewhere. */
function safeNext(raw: FormDataEntryValue | null, fallback: string) {
  const next = typeof raw === "string" ? raw : "";
  return next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : fallback;
}

const signUpSchema = z.object({
  displayName: z.string().trim().min(1, "Please tell us your name.").max(80),
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
  password: z.string().min(10, "Use at least 10 characters.").max(128),
  adult: z.literal("on", { message: "Accounts are for parents and guardians 18 or older." }),
});

export async function signUp(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = signUpSchema.safeParse({
    displayName: form.get("displayName"),
    email: form.get("email"),
    password: form.get("password"),
    adult: form.get("adult"),
  });
  const values = { displayName: String(form.get("displayName") ?? ""), email: String(form.get("email") ?? "") };
  // A hidden field people never see; simple bots fill it in.
  if (String(form.get("website") ?? "") !== "") {
    return { ok: true, message: "Almost there. We sent you an email: open the link inside to confirm your address and continue." };
  }
  if (!parsed.success) return { message: "Please check the highlighted fields.", errors: fieldErrors(parsed.error), values };
  // Someone accepting a caregiver invite goes back to the invite, not to consent.
  const invite = safeNext(form.get("next"), "");
  const after = /^\/invite\/[a-f0-9]{48}$/.test(invite) ? invite : "/parent/consent";
  if (!(await allow(["signUpIp", await clientIp()]))) return { message: RATE_LIMITED_MESSAGE, values };
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { display_name: parsed.data.displayName },
      emailRedirectTo: `${publicEnv.siteUrl}/auth/confirm?next=${encodeURIComponent(after)}`,
    },
  });
  if (error) {
    return { message: error.code === "weak_password" ? "Please choose a stronger password." : "We could not create your account. If you already have one, sign in instead.", values };
  }
  if (!data.session) {
    return { ok: true, message: "Almost there. We sent you an email: open the link inside to confirm your address and continue." };
  }
  redirect(after);
}

const signInSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address."),
  password: z.string().min(1, "Please enter your password."),
});

export async function signIn(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = signInSchema.safeParse({ email: form.get("email"), password: form.get("password") });
  const values = { email: String(form.get("email") ?? "") };
  if (!parsed.success) return { message: "Please check the highlighted fields.", errors: fieldErrors(parsed.error), values };
  if (!(await allow(["signInIp", await clientIp()], ["signInEmail", parsed.data.email]))) return { message: RATE_LIMITED_MESSAGE, values };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { message: "That email and password do not match. Please try again.", values };
  // A new sign-in always starts in the parent area, never in a child's profile.
  await endChildSessionOnDevice();
  // The hidden field fills in after hydration; the page address is the fallback.
  let next = form.get("next");
  if (!next) {
    try {
      next = new URL((await headers()).get("referer") ?? "").searchParams.get("next");
    } catch {}
  }
  redirect(safeNext(next, "/parent"));
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  await endChildSessionOnDevice();
  redirect("/");
}

export async function requestPasswordReset(_prev: FormState, form: FormData): Promise<FormState> {
  const email = z.string().trim().toLowerCase().email().safeParse(form.get("email"));
  if (!email.success) return { message: "Please enter a valid email address.", errors: { email: "Please enter a valid email address." } };
  if (!(await allow(["resetIp", await clientIp()], ["resetEmail", email.data]))) return { message: RATE_LIMITED_MESSAGE };
  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email.data, { redirectTo: `${publicEnv.siteUrl}/auth/confirm?next=/parent/settings` });
  // Same answer whether or not the account exists.
  return { ok: true, message: "If an account uses that email, a reset link is on its way." };
}

const newPasswordSchema = z
  .object({
    password: z.string().min(10, "Use at least 10 characters.").max(128, "Use 128 characters or fewer."),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { path: ["confirm"], message: "The two passwords do not match." });

/** Sets or changes the signed-in adult's password (also the landing step of a reset link). */
export async function setPassword(_prev: FormState, form: FormData): Promise<FormState> {
  const parsed = newPasswordSchema.safeParse({ password: form.get("password"), confirm: form.get("confirm") });
  if (!parsed.success) return { message: "Please check the highlighted fields.", errors: fieldErrors(parsed.error) };
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { message: "Please sign in again, then set your password." };
  if (!(await allow(["resetIp", await clientIp()], ["resetEmail", data.user.email ?? data.user.id]))) return { message: RATE_LIMITED_MESSAGE };
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "weak_password") return { message: "Please choose a stronger password.", errors: { password: "Please choose a stronger password." } };
    if (error.code === "same_password") return { message: "That is already your password." };
    if (error.code === "reauthentication_needed") return { message: "For your safety, use the “Forgot your password?” link on the sign-in page, then set it here." };
    return { message: "We could not save your password. Please try again." };
  }
  return { ok: true, message: "Password saved. You can now sign in with your email and this password." };
}

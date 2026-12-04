"use server";

import { redirect } from "next/navigation";
import { requireParent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type MfaState = { message: string; factorId?: string; qr?: string; secret?: string };

/** Starts TOTP enrollment for a staff member: returns a QR code for an authenticator app. */
export async function startEnrollment(): Promise<MfaState> {
  await requireParent();
  const supabase = await createClient();
  const { data: roles } = await supabase.rpc("my_staff_roles");
  if (!roles?.length) redirect("/parent");
  // Remove unfinished enrollments so a new QR code can be issued.
  const { data: factors } = await supabase.auth.mfa.listFactors();
  for (const f of factors?.all ?? []) if (f.status === "unverified") await supabase.auth.mfa.unenroll({ factorId: f.id });
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: `Authenticator ${new Date().toISOString().slice(0, 10)}` });
  if (error || !data) return { message: "We could not start two-step sign-in. Please try again." };
  return { message: "", factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
}

export async function verifyCode(prev: MfaState, form: FormData): Promise<MfaState> {
  await requireParent();
  const code = String(form.get("code") ?? "").replace(/\s/g, "");
  const factorId = String(form.get("factorId") ?? "");
  if (!/^\d{6}$/.test(code)) return { ...prev, message: "Enter the 6-digit code from your authenticator app." };
  const supabase = await createClient();
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
  if (error) return { ...prev, message: "That code did not work. Check the time on your device and try again." };
  await supabase.rpc("log_audit", { p_action: "staff.mfa_verified", p_target_type: "user", p_target_id: null });
  redirect("/admin");
}

"use server";

import { readHowDone } from "@/lib/learning-profile";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { endChildSessionOnDevice, requireParent } from "@/lib/auth";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { serverEnv } from "@/lib/env";
import { CONSENT_NOTICE_VERSION } from "@/lib/brand";
import { CHILD_COOKIE, CHILD_SESSION_HOURS, encodeChildSession } from "@/lib/child-session";
import { validateNickname } from "@/lib/nickname";
import { approximateAge, divisionForAge } from "@/lib/divisions";
import { avatarSchema, INTERESTS, MAX_INTERESTS } from "@/lib/avatars";

export type ActionState = { ok?: boolean; message: string; errors?: Record<string, string>; values?: Record<string, string | string[]> };

// ---------------------------------------------------------------- Consent

export async function giveConsent(_prev: ActionState, form: FormData): Promise<ActionState> {
  const adult = await requireParent();
  const signer = String(form.get("signerName") ?? "").trim();
  const errors: Record<string, string> = {};
  if (signer.length < 2 || signer.length > 120) errors.signerName = "Please type your full name to sign.";
  if (form.get("agree") !== "on") errors.agree = "Please confirm that you have read the notice and agree.";
  if (form.get("guardian") !== "on") errors.guardian = "Please confirm that you are the child's parent or legal guardian.";
  if (Object.keys(errors).length) return { message: "Please complete every step to give consent.", errors, values: { signerName: signer } };

  const supabase = await createClient();
  const { error } = await supabase.from("consent_records").insert({
    household_id: adult.householdId,
    given_by: adult.id,
    notice_version: CONSENT_NOTICE_VERSION,
    // Development method. The production method (card check or signed form) needs legal review first.
    method: "email_plus",
    signer_name: signer,
  });
  if (error) return { message: "We could not record your consent. Please try again." };
  await supabase.rpc("log_audit", { p_action: "consent.given", p_target_type: "household", p_target_id: adult.householdId });
  redirect("/parent/children/new");
}

export async function revokeConsent(form: FormData) {
  const adult = await requireParent();
  const supabase = await createClient();
  await supabase
    .from("consent_records")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", String(form.get("id")))
    .eq("household_id", adult.householdId)
    .is("revoked_at", null);
  await supabase.rpc("log_audit", { p_action: "consent.revoked", p_target_type: "household", p_target_id: adult.householdId });
  revalidatePath("/parent/settings");
}

// ---------------------------------------------------------------- Children

const childSchema = z.object({
  birthYear: z.coerce.number().int(),
  avatar: avatarSchema,
  interests: z.array(z.enum(INTERESTS)).max(MAX_INTERESTS),
});

function readChildForm(form: FormData) {
  return {
    nickname: String(form.get("nickname") ?? ""),
    parsed: childSchema.safeParse({
      birthYear: form.get("birthYear"),
      avatar: {
        look: form.get("look"),
        skin: form.get("skin"),
        hair: form.get("hair"),
        hairColor: form.get("hairColor"),
        outfit: form.get("outfit"),
        accessory: form.get("accessory"),
      },
      interests: form.getAll("interests"),
    }),
  };
}

async function pickDivision(birthYear: number) {
  const supabase = await createClient();
  const { data: divisions } = await supabase.from("divisions").select("id, slug, min_age, max_age, is_launched");
  return divisionForAge(approximateAge(birthYear), divisions ?? []);
}

/** Submitted values, returned on error so the form keeps what the parent typed. */
function childValues(form: FormData) {
  return { nickname: String(form.get("nickname") ?? ""), birthYear: String(form.get("birthYear") ?? ""), interests: form.getAll("interests").map(String) };
}

function validYear(year: number) {
  const age = approximateAge(year);
  return age >= 5 && age <= 18;
}

/**
 * One message per field, so a problem with the avatar or the interests is never
 * reported as a birth-year problem (Jay saw "Choose your child's birth year"
 * after picking a valid year).
 */
function childFormErrors(form: FormData, parsed: ReturnType<typeof childSchema.safeParse>) {
  const errors: Record<string, string> = {};
  const year = Number(form.get("birthYear"));
  if (!Number.isInteger(year) || !validYear(year)) errors.birthYear = "Choose your child's birth year.";
  if (!parsed.success) {
    const fields = new Set(parsed.error.issues.map((i) => String(i.path[0])));
    if (fields.has("interests")) errors.interests = `Choose up to ${MAX_INTERESTS} interests.`;
    if (fields.has("avatar")) errors.avatar = "Please choose the avatar again.";
  }
  return errors;
}

export async function createChild(_prev: ActionState, form: FormData): Promise<ActionState> {
  const adult = await requireParent();
  const { nickname, parsed } = readChildForm(form);
  const name = validateNickname(nickname);
  const errors: Record<string, string> = {};
  if (!name.ok) errors.nickname = name.reason;
  Object.assign(errors, childFormErrors(form, parsed));
  if (Object.keys(errors).length || !name.ok || !parsed.success) return { message: "Please check the highlighted fields.", errors, values: childValues(form) };

  const division = await pickDivision(parsed.data.birthYear);
  if (!division) return { message: "No division is open yet. Please try again later." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("child_profiles")
    .insert({
      household_id: adult.householdId,
      nickname: name.value,
      birth_year: parsed.data.birthYear,
      division_id: division.id,
      avatar: parsed.data.avatar,
      interests: parsed.data.interests,
    })
    .select("id")
    .single();
  if (error) {
    if (error.message.includes("child profile limit")) {
      return { message: "Your plan includes one child profile. A Family membership allows up to five once memberships open." };
    }
    if (error.code === "42501") redirect("/parent/consent");
    return { message: "We could not add your child. Please try again." };
  }
  await supabase.rpc("log_audit", { p_action: "child.created", p_target_type: "child_profile", p_target_id: data.id });
  // New children go straight to the My Growth Journey welcome; "Complete This Later" returns to the dashboard.
  redirect(`/parent/journey/${data.id}`);
}

export async function updateChild(_prev: ActionState, form: FormData): Promise<ActionState> {
  const adult = await requireParent();
  const id = String(form.get("id"));
  const { nickname, parsed } = readChildForm(form);
  const name = validateNickname(nickname);
  const errors: Record<string, string> = {};
  if (!name.ok) errors.nickname = name.reason;
  Object.assign(errors, childFormErrors(form, parsed));
  if (Object.keys(errors).length || !name.ok || !parsed.success) return { message: "Please check the highlighted fields.", errors, values: childValues(form) };
  const division = await pickDivision(parsed.data.birthYear);
  const supabase = await createClient();
  const { error } = await supabase
    .from("child_profiles")
    .update({
      nickname: name.value,
      birth_year: parsed.data.birthYear,
      ...(division ? { division_id: division.id } : {}),
      avatar: parsed.data.avatar,
      interests: parsed.data.interests,
    })
    .eq("id", id)
    .eq("household_id", adult.householdId);
  if (error) return { message: "We could not save your changes. Please try again." };
  revalidatePath("/parent");
  return { ok: true, message: "Saved." };
}

export async function deleteChild(_prev: ActionState, form: FormData): Promise<ActionState> {
  const adult = await requireParent();
  const id = String(form.get("id"));
  const supabase = await createClient();
  const { data: child } = await supabase.from("child_profiles").select("nickname").eq("id", id).eq("household_id", adult.householdId).maybeSingle();
  if (!child) return { message: "That profile was not found." };
  if (String(form.get("confirm") ?? "").trim().toLowerCase() !== child.nickname.toLowerCase()) {
    return { message: `Type ${child.nickname} to confirm.`, errors: { confirm: `Type ${child.nickname} to confirm.` } };
  }
  const { error } = await supabase.from("child_profiles").delete().eq("id", id).eq("household_id", adult.householdId);
  if (error) return { message: "We could not delete this profile. Please contact us and we will help." };
  await supabase.from("data_requests").insert({ household_id: adult.householdId, requested_by: adult.id, kind: "delete_child", status: "completed" });
  await supabase.rpc("log_audit", { p_action: "child.deleted", p_target_type: "child_profile", p_target_id: id });
  redirect("/parent?deleted=1");
}

/** Hands the device to a child. Children never get credentials of their own. */
export async function openChildMode(form: FormData) {
  const adult = await requireParent();
  const id = String(form.get("childId"));
  const supabase = await createClient();
  const { data: child } = await supabase.from("child_profiles").select("id").eq("id", id).eq("household_id", adult.householdId).maybeSingle();
  if (!child) redirect("/parent");
  // The database checks the household and consent, and returns the child token.
  const { data: token, error } = await supabase.rpc("child_session_open", { child: child.id });
  if (error || typeof token !== "string") redirect("/parent?childMode=failed");
  // The parent is signed out on this device: only the child session remains.
  await supabase.auth.signOut({ scope: "local" });
  const value = encodeChildSession({ token, issuedAt: Date.now() }, serverEnv().childModeSecret);
  const store = await cookies();
  // Also drop leftover sign-up and reset helper cookies (PKCE code verifiers).
  for (const { name } of store.getAll()) if (name.startsWith("sb-")) store.delete(name);
  store.set(CHILD_COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: CHILD_SESSION_HOURS * 3600,
  });
  redirect("/student");
}

// ---------------------------------------------------------------- Achievements

export async function reviewSubmission(form: FormData) {
  const adult = await requireParent();
  const decision = form.get("decision") === "approved" ? "approved" : "more_practice";
  const feedback = String(form.get("feedback") ?? "").trim().slice(0, 500);
  const supabase = await createClient();
  await supabase
    .from("achievement_submissions")
    .update({
      status: decision,
      reviewed_by: adult.id,
      parent_feedback: feedback || null,
      completed_on: decision === "approved" ? new Date().toISOString().slice(0, 10) : null,
      how_done: decision === "approved" ? readHowDone(form.getAll("how_done")) : [],
    })
    .eq("id", String(form.get("id")))
    .eq("household_id", adult.householdId)
    .eq("status", "ready_for_review");
  revalidatePath("/parent/achievements");
  revalidatePath("/parent");
}

// ---------------------------------------------------------------- Family calendar

const eventSchema = z.object({
  title: z.string().trim().min(1, "Give the activity a name.").max(120),
  startsOn: z.iso.date("Choose a date."),
  childId: z.string().uuid().or(z.literal("")),
});

export async function addFamilyEvent(_prev: ActionState, form: FormData): Promise<ActionState> {
  const adult = await requireParent();
  const parsed = eventSchema.safeParse({ title: form.get("title"), startsOn: form.get("startsOn"), childId: form.get("childId") ?? "" });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return { message: "Please check the highlighted fields.", errors, values: { title: String(form.get("title") ?? ""), startsOn: String(form.get("startsOn") ?? "") } };
  }
  const supabase = await createClient();
  const { error } = await supabase.from("family_events").insert({
    household_id: adult.householdId,
    child_id: parsed.data.childId || null,
    title: parsed.data.title,
    starts_on: parsed.data.startsOn,
    remind: form.get("remind") === "on",
    created_by: adult.id,
  });
  if (error) return { message: "We could not add this activity. Please try again." };
  revalidatePath("/parent/calendar");
  return { ok: true, message: "Added to your family calendar." };
}

export async function deleteFamilyEvent(form: FormData) {
  const adult = await requireParent();
  const supabase = await createClient();
  await supabase.from("family_events").delete().eq("id", String(form.get("id"))).eq("household_id", adult.householdId);
  revalidatePath("/parent/calendar");
}

// ---------------------------------------------------------------- Settings

export async function saveNotificationPreferences(_prev: ActionState, form: FormData): Promise<ActionState> {
  const adult = await requireParent();
  const supabase = await createClient();
  const { error } = await supabase.from("notification_preferences").upsert({
    user_id: adult.id,
    approval_emails: form.get("approval_emails") === "on",
    weekly_report: form.get("weekly_report") === "on",
    product_news: form.get("product_news") === "on",
    updated_at: new Date().toISOString(),
  });
  return error ? { message: "We could not save your preferences." } : { ok: true, message: "Preferences saved." };
}

export async function saveDisplayName(_prev: ActionState, form: FormData): Promise<ActionState> {
  const adult = await requireParent();
  const name = String(form.get("displayName") ?? "").trim();
  if (name.length < 1 || name.length > 80) return { message: "Please enter a name.", errors: { displayName: "Please enter a name." } };
  const supabase = await createClient();
  const { error } = await supabase.from("adult_profiles").update({ display_name: name }).eq("user_id", adult.id);
  return error ? { message: "We could not save your name." } : { ok: true, message: "Saved." };
}

/**
 * Deletes the adult's account. When they own the household, the household and
 * every child profile and record in it are deleted with it (database cascades).
 */
export async function deleteAccount(_prev: ActionState, form: FormData): Promise<ActionState> {
  const adult = await requireParent();
  const supabase = await createClient();
  const { error: passwordError } = await supabase.auth.signInWithPassword({ email: adult.email, password: String(form.get("password") ?? "") });
  if (passwordError) return { message: "That password is not correct.", errors: { password: "That password is not correct." } };
  const service = createServiceClient();
  await service.from("data_requests").insert({ household_id: null, requested_by: null, kind: "delete_account", status: "completed" });
  if (adult.householdRole === "owner") await service.from("households").delete().eq("id", adult.householdId);
  const { error } = await service.auth.admin.deleteUser(adult.id);
  if (error) return { message: "We could not delete your account. Please contact us and we will help." };
  await supabase.auth.signOut();
  await endChildSessionOnDevice();
  redirect("/?account=deleted");
}

"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireParent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { publicEnv } from "@/lib/env";
import { INVITE_TOKEN, PERMISSIONS, RELATIONSHIPS, inviteEmail } from "@/lib/caregivers";
import { allow, RATE_LIMITED_MESSAGE } from "@/lib/rate-limit";

export type InviteState = { ok?: boolean; message: string; link?: string; mailto?: string; errors?: Record<string, string> };

const inviteSchema = z.object({
  email: z.string().trim().toLowerCase().email("Please enter a valid email address.").max(254),
  relationship: z.enum(RELATIONSHIPS.map(([v]) => v) as [string, ...string[]]),
  children: z.array(z.string().uuid()).min(1, "Choose at least one child.").max(10),
  permissions: z.array(z.enum(PERMISSIONS.map((p) => p.value) as [string, ...string[]])).min(1, "Choose at least one thing they can do."),
});

const MESSAGES: Record<string, string> = {
  "22023": "That person is already in your family, or a child was not found.",
  "54000": "You have 10 open invites. Cancel one before sending another.",
};

export async function createInvite(_prev: InviteState, form: FormData): Promise<InviteState> {
  const adult = await requireParent();
  const parsed = inviteSchema.safeParse({
    email: form.get("email"),
    relationship: form.get("relationship"),
    children: form.getAll("children").map(String),
    permissions: form.getAll("permissions").map(String),
  });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return { message: "Please check the highlighted fields.", errors };
  }
  if (!(await allow(["inviteUser", adult.id]))) return { message: RATE_LIMITED_MESSAGE };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_household_invite", {
    p_email: parsed.data.email,
    p_relationship: parsed.data.relationship,
    p_children: parsed.data.children,
    p_permissions: parsed.data.permissions,
  });
  if (error || typeof data !== "string" || !INVITE_TOKEN.test(data)) {
    return { message: (error?.code && MESSAGES[error.code]) || "We could not create the invite. Please try again." };
  }
  revalidatePath("/parent/family-access");
  const link = `${publicEnv.siteUrl}/invite/${data}`;
  return { ok: true, message: `Invite ready for ${parsed.data.email}.`, link, mailto: inviteEmail(link, adult.displayName) };
}

export async function cancelInvite(form: FormData) {
  await requireParent();
  const supabase = await createClient();
  await supabase.rpc("revoke_household_invite", { p_invite: z.string().uuid().parse(String(form.get("id"))) });
  revalidatePath("/parent/family-access");
  redirect("/parent/family-access?saved=cancelled");
}

export async function removeCaregiver(form: FormData) {
  await requireParent();
  const supabase = await createClient();
  await supabase.rpc("remove_caregiver", { p_caregiver: z.string().uuid().parse(String(form.get("id"))) });
  revalidatePath("/parent/family-access");
  redirect(`/parent/family-access?saved=${form.get("leave") === "1" ? "left" : "removed"}`);
}

export async function acceptInvite(form: FormData) {
  const token = String(form.get("token") ?? "");
  if (!INVITE_TOKEN.test(token)) redirect("/parent");
  await requireParent();
  const supabase = await createClient();
  const { error } = await supabase.rpc("accept_household_invite", { p_token: token });
  if (error) redirect(`/invite/${token}?error=${error.code === "42501" ? "email" : "invalid"}`);
  redirect("/parent/helping?joined=1");
}

export async function reviewAsCaregiver(form: FormData) {
  await requireParent();
  const childId = z.string().uuid().parse(String(form.get("childId")));
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("caregiver_review_submission", {
    p_submission: z.string().uuid().parse(String(form.get("id"))),
    p_decision: form.get("decision") === "approved" ? "approved" : "more_practice",
    p_feedback: String(form.get("feedback") ?? "").slice(0, 500),
  });
  revalidatePath(`/parent/helping/${childId}`);
  redirect(`/parent/helping/${childId}?saved=${error || !data ? "error" : "reviewed"}`);
}

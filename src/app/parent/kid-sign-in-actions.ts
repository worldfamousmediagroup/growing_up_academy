"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { requireParent } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { FAMILY_COOKIE, kidCode } from "@/lib/kid-pictures";

export type KidSetupState = { ok?: boolean; message: string };

/** Turn kid sign-in on or off for a child, optionally with a new picture code. */
export async function saveKidSignIn(_prev: KidSetupState, form: FormData): Promise<KidSetupState> {
  await requireParent();
  const child = String(form.get("childId") ?? "");
  const turnOn = form.get("turnOn") === "on";
  const raw = String(form.get("pictures") ?? "");
  const pictures = raw ? kidCode(raw.split("-")) : null;
  if (raw && !pictures) return { message: "Choose exactly 4 pictures." };
  const supabase = await createClient();
  const { data: before } = await supabase.rpc("child_kid_sign_in_state", { child });
  if (turnOn && !pictures && !(before as { has_code?: boolean } | null)?.has_code) return { message: "Choose 4 pictures first." };
  const { error } = await supabase.rpc("child_kid_sign_in_set", { child, turn_on: turnOn, pictures });
  if (error) return { message: "We could not save that. Please try again." };
  revalidatePath(`/parent/children/${child}`);
  if (!turnOn) return { ok: true, message: "Kid sign-in is off. Any session your child opened on their own has ended." };
  return { ok: true, message: pictures ? "Saved. Show your child their 4 pictures." : "Kid sign-in is on." };
}

/** Make a new family code (the old one stops working). */
export async function renewFamilyCode(form: FormData) {
  await requireParent();
  const supabase = await createClient();
  await supabase.rpc("household_family_code", { renew: true });
  (await cookies()).delete(FAMILY_COOKIE);
  revalidatePath(`/parent/children/${String(form.get("childId") ?? "")}`);
}

/** Remember (or forget) the family code on this device, so kids skip that step. */
export async function rememberFamilyHere(form: FormData) {
  await requireParent();
  const store = await cookies();
  if (form.get("forget") === "1") {
    store.delete(FAMILY_COOKIE);
  } else {
    const supabase = await createClient();
    const { data: code } = await supabase.rpc("household_family_code", { renew: false });
    if (typeof code === "string") {
      store.set(FAMILY_COOKIE, code, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 365 * 24 * 3600 });
    }
  }
  revalidatePath(`/parent/children/${String(form.get("childId") ?? "")}`);
}

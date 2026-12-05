"use server";

import { revalidatePath } from "next/cache";
import { requireChild } from "@/lib/auth";
import { avatarSchema, type AvatarChoice } from "@/lib/avatars";
import { createPublicClient } from "@/lib/supabase/server";

/**
 * Avatar Studio save. The child picks from preset parts only (no uploads);
 * the database checks the parts again. This is the same avatar the grown-up
 * sets in the parent area, so both always agree.
 */
export async function saveMyAvatar(avatar: AvatarChoice): Promise<boolean> {
  const { token } = await requireChild();
  const parsed = avatarSchema.safeParse(avatar);
  if (!parsed.success) return false;
  const { data, error } = await createPublicClient().rpc("child_set_avatar", { token, avatar: parsed.data });
  if (error || !data) return false;
  revalidatePath("/student", "layout");
  return true;
}

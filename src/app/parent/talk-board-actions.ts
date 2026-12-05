"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireParent } from "@/lib/auth";
import { talkBoardFromForm, talkTemplateBySlug } from "@/lib/talk-boards";
import { createClient } from "@/lib/supabase/server";

/**
 * Parent controls for talk boards. Row-level security limits every write to
 * the parent's household; ids are still checked here so a wrong id fails clearly.
 */

const UUID = /^[0-9a-f-]{36}$/i;

async function ownChild(childId: string) {
  const adult = await requireParent();
  if (!UUID.test(childId)) redirect("/parent");
  const supabase = await createClient();
  const { data: child } = await supabase.from("child_profiles").select("id, household_id").eq("id", childId).eq("household_id", adult.householdId).maybeSingle();
  if (!child) redirect("/parent");
  return { supabase, child };
}

const list = (childId: string, note: string) => `/parent/children/${childId}/talk-boards?${note}`;

/** Copies a starting point into a new board the parent can then edit. */
export async function addTalkBoardFromTemplate(form: FormData) {
  const childId = String(form.get("childId") ?? "");
  const { supabase, child } = await ownChild(childId);
  const t = talkTemplateBySlug(String(form.get("template") ?? ""));
  if (!t) redirect(list(childId, "error=template"));
  const { data, error } = await supabase
    .from("talk_boards")
    .insert({ household_id: child.household_id, child_id: child.id, title: t.title, cells: t.cells, columns: t.columns, template: t.slug })
    .select("id")
    .single();
  if (error || !data) redirect(list(childId, "error=limit"));
  revalidatePath(`/parent/children/${childId}/talk-boards`);
  redirect(`/parent/children/${childId}/talk-boards/${data.id}?saved=created`);
}

export async function saveTalkBoard(form: FormData) {
  const childId = String(form.get("childId") ?? "");
  const boardId = String(form.get("boardId") ?? "");
  const { supabase, child } = await ownChild(childId);
  const parsed = talkBoardFromForm(form);
  const back = `/parent/children/${childId}/talk-boards/${boardId || "new"}`;
  if (!parsed.success) redirect(`${back}?error=${encodeURIComponent(parsed.error.issues[0]?.message ?? "Please check the board.")}`);
  const row = { ...parsed.data, household_id: child.household_id, child_id: child.id };
  if (boardId) {
    if (!UUID.test(boardId)) redirect(list(childId, "error=save"));
    const { error } = await supabase.from("talk_boards").update(row).eq("id", boardId).eq("child_id", child.id);
    if (error) redirect(`${back}?error=${encodeURIComponent("We could not save that. Please try again.")}`);
  } else {
    const { error } = await supabase.from("talk_boards").insert(row);
    if (error) redirect(list(childId, "error=limit"));
  }
  revalidatePath(`/parent/children/${childId}/talk-boards`);
  redirect(list(childId, "saved=board"));
}

export async function setTalkBoardActive(form: FormData) {
  const childId = String(form.get("childId") ?? "");
  const { supabase, child } = await ownChild(childId);
  await supabase.from("talk_boards").update({ is_active: form.get("active") === "true" }).eq("id", String(form.get("boardId"))).eq("child_id", child.id);
  revalidatePath(`/parent/children/${childId}/talk-boards`);
  redirect(list(childId, "saved=board"));
}

export async function deleteTalkBoard(form: FormData) {
  const childId = String(form.get("childId") ?? "");
  const { supabase, child } = await ownChild(childId);
  await supabase.from("talk_boards").delete().eq("id", String(form.get("boardId"))).eq("child_id", child.id);
  revalidatePath(`/parent/children/${childId}/talk-boards`);
  redirect(list(childId, "saved=deleted"));
}

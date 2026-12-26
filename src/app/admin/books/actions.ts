"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { hasRole, requireStaff } from "@/lib/auth";
import { bookPackage, pageContent, textToParas } from "@/lib/storybook";

/**
 * Manage Books. The database checks every one of these again: editors change
 * drafts, reviewers approve, publish and change what children already read
 * (supabase/migrations/20261226000100_digital_library.sql).
 */
export type Result = { ok: boolean; message: string };

const FILE = /^[a-z0-9][a-z0-9-]*\.(webp|jpg|png|mp3|pdf|epub)$/;
const SLUG = /^[a-z0-9-]{2,60}$/;

function refresh() {
  // At once, not after the next visitor: a book that is taken back must be gone.
  updateTag("catalog");
  revalidatePath("/admin/books", "layout");
}

/** Loads a finished book's words and activities as a private draft. */
export async function importBook(json: string): Promise<Result & { slug?: string; edition?: number }> {
  const { supabase } = await requireStaff(["content_editor"]);
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return { ok: false, message: "That book file could not be read." };
  }
  const parsed = bookPackage.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const page = issue.path[0] === "pages" && typeof issue.path[1] === "number" ? ` (page ${issue.path[1] + 1})` : "";
    return { ok: false, message: `The book file is not complete${page}: ${issue.message}` };
  }
  const { data, error } = await supabase.rpc("storybook_import", { pkg: parsed.data });
  if (error) return { ok: false, message: "The book could not be loaded." };
  refresh();
  return { ok: true, message: `${parsed.data.title} is loaded as a private draft.`, slug: parsed.data.slug, edition: data as number };
}

/** A one-time address the browser sends one file to, so big files never pass through the website. */
export async function bookUploadUrl(slug: string, edition: number, name: string): Promise<{ url: string } | { error: string }> {
  const { supabase } = await requireStaff(["content_editor", "content_reviewer"]);
  if (!SLUG.test(slug) || !Number.isInteger(edition) || edition < 1 || !FILE.test(name)) return { error: "This file name does not fit a book." };
  const { data, error } = await supabase.storage.from("books").createSignedUploadUrl(`${slug}/${edition}/${name}`, { upsert: true });
  return error || !data ? { error: "You can't change the files of this edition." } : { url: data.signedUrl };
}

export async function finishUpload() {
  await requireStaff(["content_editor", "content_reviewer"]);
  refresh();
}

const access = z.object({
  book: z.string().uuid(),
  edition: z.coerce.number().int().min(1),
  access: z.enum(["free", "premium", "family"]),
  preview: z.coerce.number().int().min(0).max(40),
});

export async function publishBook(_prev: Result, form: FormData): Promise<Result> {
  const { supabase, roles } = await requireStaff(["content_reviewer"]);
  if (!hasRole(roles, "content_reviewer")) return { ok: false, message: "A reviewer publishes books." };
  const parsed = access.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: "Check who can read it and the number of preview pages." };
  if (form.get("approved") !== "on") return { ok: false, message: "Tick the box to say you have read and approved the book." };
  const when = String(form.get("release_at") ?? "");
  if (when && Number.isNaN(Date.parse(when))) return { ok: false, message: "Check the release date." };
  const { error } = await supabase.rpc("storybook_publish", {
    book: parsed.data.book, wanted_edition: parsed.data.edition, new_access: parsed.data.access, new_preview: parsed.data.preview, release_at: when || null,
  });
  if (error) return { ok: false, message: error.code === "P0001" ? error.message : "The book could not be published." };
  refresh();
  return { ok: true, message: when && Date.parse(when) > Date.now() ? "Scheduled." : "Published. Children can read it now." };
}

export async function unpublishBook(form: FormData) {
  const { supabase } = await requireStaff(["content_reviewer"]);
  await supabase.rpc("storybook_unpublish", { book: String(form.get("book")), wanted_edition: Number(form.get("edition")) });
  refresh();
}

export async function setBookAccess(form: FormData) {
  const { supabase } = await requireStaff(["content_reviewer"]);
  const parsed = access.safeParse(Object.fromEntries(form));
  if (!parsed.success) return;
  await supabase.rpc("storybook_set_access", { book: parsed.data.book, wanted_edition: parsed.data.edition, new_access: parsed.data.access, new_preview: parsed.data.preview });
  refresh();
}

const lines = (v: FormDataEntryValue | null, max: number) => String(v ?? "").split("\n").map((l) => l.trim().slice(0, 240)).filter(Boolean).slice(0, max);

/** The words about a book: its shelf, its courses and what parents see. */
export async function saveBookDetails(_prev: Result, form: FormData): Promise<Result> {
  const { supabase } = await requireStaff(["content_editor", "content_reviewer"]);
  const parsed = z.object({
    id: z.string().uuid(), title: z.string().trim().min(1).max(120), subtitle: z.string().trim().max(160),
    age_min: z.coerce.number().int().min(3).max(18), age_max: z.coerce.number().int().min(3).max(18), program_id: z.string().uuid(),
  }).refine((d) => d.age_min <= d.age_max).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: "Check the title, the ages and the course." };
  const { id, ...rest } = parsed.data;
  const { data, error } = await supabase.from("storybooks").update({
    ...rest,
    related_programs: form.getAll("related").map(String).filter((s) => SLUG.test(s)).slice(0, 6),
    objectives: lines(form.get("objectives"), 12),
    discussion_questions: lines(form.get("discussion"), 8),
    home_practice: String(form.get("home_practice") ?? "").trim().slice(0, 400),
  }).eq("id", id).select("id");
  if (error || !data?.length) return { ok: false, message: "That could not be saved." };
  await supabase.rpc("log_audit", { p_action: "storybook.details", p_target_type: "storybook", p_target_id: id, p_details: {} });
  refresh();
  return { ok: true, message: "Saved." };
}

/** Changes one page's words. The rest of the book, and children's places in it, are left alone. */
export async function saveBookPage(_prev: Result, form: FormData): Promise<Result> {
  const { supabase } = await requireStaff(["content_editor", "content_reviewer"]);
  const id = String(form.get("id"));
  if (!z.string().uuid().safeParse(id).success) return { ok: false, message: "That page was not found." };
  const { data: row } = await supabase.from("storybook_pages").select("storybook_id, edition, page_number, content").eq("id", id).maybeSingle();
  const before = pageContent.safeParse(row?.content);
  if (!row || !before.success) return { ok: false, message: "That page was not found." };
  const old = before.data;
  const next = pageContent.safeParse({
    ...old,
    title: String(form.get("title") ?? "").trim() || undefined,
    paras: old.paras ? textToParas(String(form.get("text") ?? "")) : undefined,
    picture: old.picture ? { ...old.picture, alt: String(form.get("alt") ?? "").trim() } : undefined,
  });
  if (!next.success || (old.paras && !next.data.paras?.length)) return { ok: false, message: "Every page needs its words and a picture description." };
  const { data, error } = await supabase.from("storybook_pages").update({ content: next.data }).eq("id", id).select("id");
  if (error || !data?.length) return { ok: false, message: "A reviewer changes a page that children can already read." };
  await supabase.rpc("log_audit", {
    p_action: "storybook.page", p_target_type: "storybook", p_target_id: row.storybook_id, p_details: { edition: row.edition, page: row.page_number, before: old },
  });
  refresh();
  return { ok: true, message: "Saved." };
}

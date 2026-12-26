import "server-only";
import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/auth";

/** One edition with its pages and activities, drafts included. Staff only (row-level security checks again). */
export async function loadEdition(params: Promise<{ slug: string; edition: string }>) {
  const { supabase } = await requireStaff(["content_editor", "content_reviewer"]);
  const { slug, edition } = await params;
  const number = Number(edition);
  const { data: book } = await supabase.from("storybooks").select("id, slug, title").eq("slug", slug).maybeSingle();
  if (!book || !Number.isInteger(number)) notFound();
  const [{ data: row }, { data: pages }, { data: activities }] = await Promise.all([
    supabase.from("storybook_editions").select("number, cover_file, cover_alt").eq("storybook_id", book.id).eq("number", number).maybeSingle(),
    supabase.from("storybook_pages").select("id, page_number, layout, content").eq("storybook_id", book.id).eq("edition", number).order("page_number"),
    supabase.from("activities").select("id, type, title, prompt, config, is_sample").eq("storybook_id", book.id).eq("edition", number).order("sort_order"),
  ]);
  if (!row) notFound();
  return { supabase, book, row, pages: pages ?? [], activities: activities ?? [] };
}

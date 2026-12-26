import "server-only";
import { parsePages, type StoryPage } from "@/lib/storybook";
import { createPublicClient } from "@/lib/supabase/server";

/** Where a live edition's files are served. The route checks every request (app/book-files). */
export const bookFiles = (slug: string, edition: number) => `/book-files/${slug}/${edition}/`;

export type BookAccess = "full" | "preview" | "locked";

/**
 * The pages this reader may open: a child (their session token) or a visitor
 * (null). The database decides from the family's plan and never sends a locked
 * page. Not cached, because the answer belongs to one family.
 */
export async function readBook(slug: string, token: string | null): Promise<{ access: BookAccess; edition: number; pageCount: number; audio: string[]; pages: StoryPage[] } | null> {
  const { data } = await createPublicClient().rpc("read_storybook", { book_slug: slug, token });
  if (!data) return null;
  const d = data as { access: BookAccess; edition: number; page_count: number; audio: string[]; pages: Parameters<typeof parsePages>[0] };
  return { access: d.access, edition: d.edition, pageCount: d.page_count, audio: d.audio, pages: parsePages(d.pages) };
}

export type ReadingRow = {
  storybook_id: string;
  page_number: number;
  pages_total: number;
  finished: boolean;
  finished_this_edition: boolean;
  updated_at: string;
};

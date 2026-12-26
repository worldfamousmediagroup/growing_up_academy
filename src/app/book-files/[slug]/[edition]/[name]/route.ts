import type { NextRequest } from "next/server";
import { getChildToken } from "@/lib/auth";
import { createClient, createPublicClient, createServiceClient } from "@/lib/supabase/server";

const TYPES: Record<string, string> = {
  webp: "image/webp", jpg: "image/jpeg", png: "image/png", mp3: "audio/mpeg", pdf: "application/pdf", epub: "application/epub+zip",
};

/**
 * A book's pictures, narration and downloads, from the private "books" bucket.
 *
 * The database decides (storybook_file_allowed): it knows the child from the
 * device's session, or the parent from their sign-in, and checks the family's
 * plan and the page. Only after a yes is the file fetched with the service
 * key, and only at the exact address that was approved. Staff open drafts
 * through their own signed-in, two-step access instead.
 */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ slug: string; edition: string; name: string }> }) {
  const { slug, edition, name } = await params;
  const type = TYPES[name.split(".").pop() ?? ""];
  if (!type || !/^[a-z0-9-]{2,60}$/.test(slug) || !/^[1-9]\d{0,3}$/.test(edition) || !/^[a-z0-9][a-z0-9-]*\.[a-z0-9]+$/.test(name)) {
    return new Response("Not found", { status: 404 });
  }
  const path = `${slug}/${edition}/${name}`;
  const token = await getChildToken();
  const db = token ? createPublicClient() : await createClient();
  const { data: allowed } = await db.rpc("storybook_file_allowed", { book_slug: slug, wanted_edition: Number(edition), file: name, token });
  const { data: file } = await (allowed === true ? createServiceClient() : db).storage.from("books").download(path);
  if (!file) return new Response("Not found", { status: 404 });
  const headers: Record<string, string> = {
    "Content-Type": type,
    "Content-Length": String(file.size),
    // Kept only by this browser, and not for long: a picture can be replaced.
    "Cache-Control": allowed === true ? "private, max-age=3600" : "private, no-store",
  };
  if (type.startsWith("application/")) headers["Content-Disposition"] = `attachment; filename="${slug}.${name.split(".").pop()}"`;
  return new Response(file.stream(), { headers });
}

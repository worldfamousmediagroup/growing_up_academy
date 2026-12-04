import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createPublicClient } from "@/lib/supabase/server";

/**
 * Public, published catalog data. Read with the anonymous key, so row-level
 * security only ever returns published content. Cached for a few minutes and
 * refreshed immediately when an admin publishes (revalidateTag('catalog')).
 */

export type Program = {
  id: string;
  slug: string;
  name: string;
  summary: string;
  description: string;
  topics: string[];
  campus_location: string;
  accent_color: string;
  release_state: "available" | "coming_later" | "hidden";
  requires_premium: boolean;
  sort_order: number;
  divisions: { slug: string; name: string }[];
};

export async function getPrograms(): Promise<Program[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  const db = createPublicClient();
  const { data, error } = await db
    .from("programs")
    .select("id, slug, name, summary, description, topics, campus_location, accent_color, release_state, requires_premium, sort_order, program_divisions(divisions(slug, name, sort_order))")
    .order("sort_order");
  if (error) throw error;
  return (data ?? []).map((p) => ({
    ...p,
    divisions: (p.program_divisions ?? [])
      .map((pd: { divisions: unknown }) => pd.divisions as { slug: string; name: string; sort_order: number } | null)
      .filter((d): d is { slug: string; name: string; sort_order: number } => !!d)
      .sort((a, b) => a.sort_order - b.sort_order),
  })) as Program[];
}

export async function getDivisions() {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  const db = createPublicClient();
  const { data, error } = await db.from("divisions").select("id, slug, name, tagline, min_age, max_age, theme, is_launched, sort_order").order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function getCharacters() {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  const db = createPublicClient();
  const { data, error } = await db
    .from("characters")
    .select("slug, name, age, role, personality, growth_area, signature_color, signature_quote, appearance_state, educational_role")
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function getStorybooks() {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  const db = createPublicClient();
  const { data, error } = await db
    .from("storybooks")
    .select("slug, series, book_number, title, subtitle, summary, objectives, amazon_url, is_sample")
    .order("book_number");
  if (error) throw error;
  return data ?? [];
}

export async function getPlans() {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  const db = createPublicClient();
  const { data, error } = await db
    .from("plans")
    .select("id, slug, name, description, features, max_children, is_free, is_public, sort_order, plan_prices(id, interval, amount_cents, currency, is_active)")
    .eq("is_public", true)
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
}

export async function getLevels() {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  const db = createPublicClient();
  const { data } = await db.from("levels").select("slug, name, title, required_verified, requires_all_badges").order("sort_order");
  return data ?? [];
}

export function formatPrice(cents: number, interval: string) {
  if (cents === 0) return "Free";
  const amount = (cents / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
  return interval === "year" ? `${amount} / year` : interval === "month" ? `${amount} / month` : amount;
}

export async function isFlagOn(key: string): Promise<boolean> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  const { data } = await createPublicClient().from("feature_flags").select("enabled").eq("key", key).maybeSingle();
  return data?.enabled === true;
}

export type BookCharacter = { slug: string; name: string; color: string };

/**
 * A published storybook with its pages, quizzes and the characters who appear,
 * or null. Pages and quizzes that do not match the content schema are left out.
 */
export async function getBook(slug: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  const { parsePages, parseQuiz } = await import("@/lib/storybook");
  const db = createPublicClient();
  const { data: book } = await db
    .from("storybooks")
    .select("id, slug, title, subtitle, summary, book_number, is_sample")
    .eq("slug", slug)
    .maybeSingle();
  if (!book) return null;
  const [{ data: pages }, { data: quizzes }, { data: characters }, { data: challenge }] = await Promise.all([
    db.from("storybook_pages").select("page_number, layout, content").eq("storybook_id", book.id).order("page_number"),
    db.from("activities").select("id, type, title, prompt, config, is_sample").eq("storybook_id", book.id).order("sort_order"),
    db.from("characters").select("slug, name, signature_color").order("sort_order"),
    db.from("achievements").select("id, title").eq("related_storybook_id", book.id).limit(1).maybeSingle(),
  ]);
  return {
    ...book,
    pages: parsePages(pages ?? []),
    quizzes: (quizzes ?? []).map(parseQuiz).filter((q) => q !== null),
    characters: (characters ?? []).map((c) => ({ slug: c.slug, name: c.name, color: c.signature_color })) as BookCharacter[],
    challenge: challenge ?? null,
  };
}

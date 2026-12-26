import Link from "next/link";
import { notFound } from "next/navigation";
import { BookCover } from "@/components/library/book-card";
import { Card, Container } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { getStorybooks } from "@/lib/catalog";
import { bookFiles, type BookAccess } from "@/lib/library";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Reading report" };

/** What a child is reading, what it is about, and one small thing to try at home. */
export default async function ReadingReport({ params }: { params: Promise<{ id: string }> }) {
  const adult = await requireParent();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const { data: child } = await supabase.from("child_profiles").select("id, nickname").eq("id", id).eq("household_id", adult.householdId).maybeSingle();
  if (!child) notFound();
  const [books, { data: progress }, { data: certificates }, { data: results }, { data: words }, { data: challenges }, { data: submissions }, { data: plan }] = await Promise.all([
    getStorybooks(),
    supabase.from("storybook_progress").select("storybook_id, page_number, pages_total, finished_at, edition, finished_edition, updated_at").eq("child_id", id).order("updated_at", { ascending: false }),
    supabase.from("certificates").select("id, reference_id").eq("child_id", id).eq("kind", "book"),
    supabase.from("activity_results").select("activity_id, activity:activities(storybook_id, edition)").eq("child_id", id),
    supabase.from("storybooks").select("id, discussion_questions, home_practice"),
    supabase.from("achievements").select("id, title, related_storybook_id").not("related_storybook_id", "is", null),
    supabase.from("achievement_submissions").select("achievement_id, status").eq("child_id", id),
    supabase.from("learning_plans").select("learning_plan_items(kind, item_key, sort_order, horizon)").eq("child_id", id).eq("status", "approved").maybeSingle(),
  ]);
  const read = (progress ?? []).flatMap((p) => {
    const book = books.find((b) => b.id === p.storybook_id);
    return book ? [{ ...p, book, done: p.finished_edition === book.edition }] : [];
  });
  const planned = ((plan?.learning_plan_items ?? []) as { kind: string; item_key: string; sort_order: number; horizon: number }[])
    .filter((i) => i.kind === "storybook").sort((a, b) => a.horizon - b.horizon || a.sort_order - b.sort_order).map((i) => i.item_key.replace("storybook:", ""));
  const unread = books.filter((b) => b.page_count > 0 && !read.some((r) => r.book.id === b.id));
  const next = planned.map((s) => unread.find((b) => b.slug === s)).find(Boolean) ?? unread[0];
  const access = new Map(await Promise.all(read.map(async (r) => {
    const { data } = await supabase.rpc("storybook_access", { book: r.book.id, household: adult.householdId });
    return [r.book.id, data as BookAccess] as const;
  })));
  const cover = (b: (typeof books)[number]) => ({ title: b.title, number: b.book_number, cover: b.cover_file ? { src: `${bookFiles(b.slug, b.edition)}${b.cover_file}`, alt: b.cover_alt } : null });
  const { data: files } = await supabase.rpc("storybook_downloads");
  const downloads = (files ?? []) as { slug: string; edition: number; file: string }[];
  const finished = read.filter((r) => r.done).length;
  return (
    <Container className="max-w-4xl space-y-6 py-10">
      <Link href={`/parent/children/${child.id}`} className="font-bold text-royal">← {child.nickname}</Link>
      <h1 className="text-4xl">{child.nickname}&apos;s reading</h1>
      <p className="text-lg text-ink-soft">
        {read.length === 0 ? `${child.nickname} has not opened a book yet.` : `${read.length} ${read.length === 1 ? "book" : "books"} opened, ${finished} finished.`}
      </p>
      {read.map((r) => {
        const about = (words ?? []).find((w) => w.id === r.book.id);
        const tried = (results ?? []).filter((a) => {
          const from = a.activity as unknown as { storybook_id: string | null; edition: number } | null;
          return from?.storybook_id === r.book.id && from.edition === r.book.edition;
        }).length;
        const challenge = (challenges ?? []).find((c) => c.related_storybook_id === r.book.id);
        const challengeDone = (submissions ?? []).some((s) => s.achievement_id === challenge?.id && s.status === "approved");
        const certificate = (certificates ?? []).find((c) => c.reference_id === r.book.id);
        const canDownload = access.get(r.book.id) === "full" ? downloads.filter((d) => d.slug === r.book.slug && d.edition === r.book.edition) : [];
        return (
          <Card key={r.book.id} className="grid gap-5 sm:grid-cols-[10rem_1fr]">
            <BookCover book={cover(r.book)} className="max-w-40 self-start" />
            <div className="space-y-3">
              <h2 className="text-2xl">{r.book.title}</h2>
              <p className="font-bold">
                {r.done ? "Finished" : r.edition === r.book.edition ? `On page ${r.page_number} of ${r.pages_total}` : "There is a new illustrated edition to read"}
                {r.book.activity_count > 0 && ` · ${tried} of ${r.book.activity_count} activities tried`}
              </p>
              {r.book.objectives.length > 0 && <p className="text-ink-soft"><b>What it covers:</b> {r.book.objectives.join(", ")}.</p>}
              {about?.home_practice && <p><b>Try it at home:</b> {about.home_practice}</p>}
              {about && about.discussion_questions.length > 0 && (
                <details>
                  <summary className="min-h-11 cursor-pointer font-bold text-royal">Questions to talk about together</summary>
                  <ul className="mt-1 list-disc space-y-1 pl-6">{about.discussion_questions.map((q: string) => <li key={q}>{q}</li>)}</ul>
                </details>
              )}
              {challenge && <p><b>Real-world challenge:</b> {challenge.title} {challengeDone && "(approved by you)"}</p>}
              <div className="flex flex-wrap gap-4">
                {certificate && <Link href={`/parent/certificates/${certificate.id}`} className="font-bold text-royal underline">Print the certificate</Link>}
                {canDownload.map((d) => (
                  <a key={d.file} href={`${bookFiles(d.slug, d.edition)}${d.file}`} className="font-bold text-royal underline">Download the {d.file.endsWith("pdf") ? "PDF" : "EPUB"}</a>
                ))}
              </div>
            </div>
          </Card>
        );
      })}
      {next && (
        <Card className="grid gap-5 bg-sky/10 sm:grid-cols-[7rem_1fr]">
          <BookCover book={cover(next)} className="max-w-28 self-start" />
          <div>
            <h2 className="text-2xl">A good next book: {next.title}</h2>
            <p className="mt-1 text-ink-soft">{next.summary}</p>
          </div>
        </Card>
      )}
    </Container>
  );
}

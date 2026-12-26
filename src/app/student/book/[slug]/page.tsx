import Link from "next/link";
import { notFound } from "next/navigation";
import { StoryReader, type IllustratedBook } from "@/components/storybook/reader";
import { requireChild } from "@/lib/auth";
import { getBook, isFlagOn } from "@/lib/catalog";
import { bookFiles, readBook, type ReadingRow } from "@/lib/library";
import { createPublicClient } from "@/lib/supabase/server";
import { getChildLearning } from "@/lib/student";
import { recordActivity, saveReading } from "../../actions";

export const metadata = { title: "Storybook" };

const LIBRARY = "/student/place/storybook-library";

/** The interactive reader. Opens where the child left off. */
export default async function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { token, child } = await requireChild();
  const { slug } = await params;
  if (!(await isFlagOn("storybook_engine"))) notFound();
  const opened = await readBook(slug, token);
  const book = opened && (await getBook(slug, opened.edition));
  if (!book || !opened || opened.pageCount === 0) notFound();
  if (opened.pages.length === 0) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 rounded-3xl bg-white p-8 text-center shadow-card">
        <h1 className="text-4xl">{book.title}</h1>
        <p className="text-xl">This book is not open for you yet. Ask your grown-up about it.</p>
        <Link href={LIBRARY} className="gua-btn">Find another book</Link>
      </div>
    );
  }
  const db = createPublicClient();
  const [{ data }, { profile }, { data: results }, { data: certificates }] = await Promise.all([
    db.rpc("child_reading", { token }),
    getChildLearning(token),
    db.rpc("child_activity_results", { token }),
    db.rpc("child_certificates", { token }),
  ]);
  const saved = ((data ?? []) as ReadingRow[]).find((r) => r.storybook_id === book.id);
  // A finished book opens at the start again; otherwise at the saved page.
  const startPage = saved && !saved.finished_this_edition ? saved.page_number : 1;
  const rows = ((results ?? []) as { activity_id: string; solved: boolean }[]).filter((r) => book.quizzes.some((q) => q.id === r.activity_id));
  const illustrated: IllustratedBook | undefined = book.cover_file
    ? {
        files: bookFiles(book.slug, book.edition),
        cover: { file: book.cover_file, alt: book.cover_alt },
        pageCount: opened.pageCount,
        audio: opened.audio,
        quizzes: book.quizzes,
        tried: rows.map((r) => r.activity_id),
        solved: rows.filter((r) => r.solved).map((r) => r.activity_id),
        record: recordActivity,
        readerName: child.nickname,
        earnedAt: ((certificates ?? []) as { kind: string; title: string; issued_at: string }[]).find((c) => c.kind === "book" && c.title === book.title)?.issued_at ?? null,
      }
    : undefined;
  return (
    <StoryReader
      title={book.title}
      isSample={book.is_sample}
      pages={opened.pages}
      characters={book.characters}
      startPage={startPage}
      quizHref={`/student/book/${book.slug}/quiz`}
      challengeHref={book.challenge ? "/student/achievements" : null}
      exitHref={LIBRARY}
      save={saveReading.bind(null, book.id)}
      readToMeFirst={profile.read_aloud && profile.preset === "read_to_me" && !profile.mute_all}
      narrationRate={profile.narration_rate}
      book={illustrated}
    />
  );
}

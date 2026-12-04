import { notFound } from "next/navigation";
import { StoryReader } from "@/components/storybook/reader";
import { requireChild } from "@/lib/auth";
import { getBook, isFlagOn } from "@/lib/catalog";
import { createPublicClient } from "@/lib/supabase/server";
import { saveReading } from "../../actions";

export const metadata = { title: "Storybook" };

/** The interactive reader. Opens where the child left off. */
export default async function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { token } = await requireChild();
  const { slug } = await params;
  if (!(await isFlagOn("storybook_engine"))) notFound();
  const book = await getBook(slug);
  if (!book || book.pages.length === 0) notFound();
  const { data } = await createPublicClient().rpc("child_reading", { token });
  const saved = ((data ?? []) as { storybook_id: string; page_number: number; finished: boolean }[]).find((r) => r.storybook_id === book.id);
  // A finished book opens at the start again; otherwise at the saved page.
  const startPage = saved && !saved.finished ? saved.page_number : 1;
  return (
    <StoryReader
      title={book.title}
      isSample={book.is_sample}
      pages={book.pages}
      characters={book.characters}
      startPage={startPage}
      quizHref={`/student/book/${book.slug}/quiz`}
      challengeHref={book.challenge ? "/student/achievements" : null}
      exitHref="/student/place/storybook-library"
      save={saveReading.bind(null, book.id)}
    />
  );
}

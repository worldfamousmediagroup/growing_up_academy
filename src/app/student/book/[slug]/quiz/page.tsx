import Link from "next/link";
import { notFound } from "next/navigation";
import { QuizList } from "@/components/storybook/quiz";
import { requireChild } from "@/lib/auth";
import { getBook, isFlagOn } from "@/lib/catalog";
import { bookFiles } from "@/lib/library";
import { createPublicClient } from "@/lib/supabase/server";
import { recordActivity } from "../../../actions";
import { PageTitle } from "@/components/gua/ui";

export const metadata = { title: "Quiz games" };

export default async function BookQuizPage({ params }: { params: Promise<{ slug: string }> }) {
  const { token } = await requireChild();
  const { slug } = await params;
  if (!(await isFlagOn("storybook_engine"))) notFound();
  const book = await getBook(slug);
  if (!book || book.quizzes.length === 0) notFound();
  const { data } = await createPublicClient().rpc("child_activity_results", { token });
  const solved = ((data ?? []) as { activity_id: string; solved: boolean }[]).filter((r) => r.solved).map((r) => r.activity_id);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link href={`/student/book/${book.slug}`} className="gua-btn gua-btn-white gua-btn-sm">← Back to the book</Link>
      <PageTitle icon="controller" title={`${book.title}: quiz games`} />
      <QuizList quizzes={book.quizzes} record={recordActivity} solvedIds={solved} files={bookFiles(book.slug, book.edition)} />
      {book.challenge && (
        <div className="rounded-3xl bg-midnight p-6 text-white shadow-card">
          <p className="text-sm font-bold uppercase tracking-widest text-gold-light">Real-world challenge</p>
          <p className="mt-2 font-display text-2xl">{book.challenge.title}</p>
          <Link href="/student/achievements" className="mt-4 inline-flex min-h-12 items-center rounded-full bg-gold px-6 font-bold text-ink">Go to my challenges</Link>
        </div>
      )}
    </div>
  );
}

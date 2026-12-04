import { notFound } from "next/navigation";
import { TrueCharmDemo, DEMO_QUESTIONS } from "@/components/true-charm-demo";
import { Container, PageHeader, SampleLabel } from "@/components/ui";
import { QuizList } from "@/components/storybook/quiz";
import { getBook, getStorybooks } from "@/lib/catalog";

export async function generateStaticParams() {
  return (await getStorybooks()).map((b) => ({ slug: b.slug }));
}

/** Free companion page: no account, no subscription. Printed QR codes point here through /q/<code>. */
export default async function CompanionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const book = (await getStorybooks()).find((b) => b.slug === slug);
  if (!book) notFound();
  // The same quiz games as in the academy, from the book's approved source. No results are saved here.
  const full = await getBook(slug);
  const quizzes = full?.quizzes ?? [];
  const challenge = full?.pages.find((p) => p.layout === "challenge")?.content.narration;
  return (
    <>
      <PageHeader eyebrow={`Companion activities · Book ${book.book_number}`} title={`${book.title}: try it at home`}>
        Free activities to enjoy after reading. No account needed.
      </PageHeader>
      <Container className="space-y-6 py-14">
        <SampleLabel>Sample activities until the book&apos;s final activities are approved</SampleLabel>
        {quizzes.length > 0 ? <QuizList quizzes={quizzes} /> : <TrueCharmDemo questions={DEMO_QUESTIONS} />}
        <div className="rounded-(--radius-card) bg-white p-6 shadow-card">
          <h2 className="text-2xl">Real-world challenge</h2>
          <p className="mt-2 text-ink-soft">
            {challenge ??
              "Greet someone politely today and introduce yourself: smile, say hello, say your name, and ask theirs. Talk about how it felt with a grown-up afterwards."}
          </p>
        </div>
      </Container>
    </>
  );
}

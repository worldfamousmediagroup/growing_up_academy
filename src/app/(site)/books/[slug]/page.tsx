import { notFound } from "next/navigation";
import { ButtonLink, Card, Container, PageHeader } from "@/components/ui";
import { getStorybooks } from "@/lib/catalog";

export async function generateStaticParams() {
  return (await getStorybooks()).map((b) => ({ slug: b.slug }));
}

export default async function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const book = (await getStorybooks()).find((b) => b.slug === slug);
  if (!book) notFound();
  return (
    <>
      <PageHeader eyebrow={`Charm School Kids · Book ${book.book_number}`} title={book.title}>
        {book.summary}
      </PageHeader>
      <Container className="grid gap-8 py-14 lg:grid-cols-[2fr_1fr]">
        <div>
          {book.objectives.length > 0 && (
            <>
              <h2 className="text-2xl">What this book teaches</h2>
              <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                {book.objectives.map((o: string) => (
                  <li key={o} className="rounded-xl bg-white px-4 py-3 shadow-card">
                    {o}
                  </li>
                ))}
              </ul>
            </>
          )}
          <p className="mt-6 text-ink-soft">
            Each book has about 40 pages: an introduction, 30 illustrated story pages, five activity and quiz pages, a
            real-world challenge, answers, and a certificate to fill in.
          </p>
        </div>
        <Card>
          <h2 className="text-xl">Get the book</h2>
          {book.amazon_url ? (
            <ButtonLink href={book.amazon_url} variant="gold" className="mt-4 w-full">
              Buy on Amazon
            </ButtonLink>
          ) : (
            <p className="mt-2 text-ink-soft">The printed edition is not available yet.</p>
          )}
          <ButtonLink href={`/books/${book.slug}/companion`} variant="secondary" className="mt-3 w-full">
            Free companion activities
          </ButtonLink>
        </Card>
      </Container>
    </>
  );
}

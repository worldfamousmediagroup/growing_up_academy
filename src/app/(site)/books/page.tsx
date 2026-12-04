import Link from "next/link";
import { Container, PageHeader, SampleLabel } from "@/components/ui";
import { getStorybooks } from "@/lib/catalog";
import { BRAND } from "@/lib/brand";

export const metadata = { title: "Storybook Collection" };

export default async function BooksPage() {
  const books = await getStorybooks();
  return (
    <>
      <PageHeader eyebrow="Charm School Kids" title={BRAND.series}>
        Five illustrated books, printed on demand and read online. Each printed book carries a QR code that opens free
        companion activities, with no account and no subscription needed.
      </PageHeader>
      <Container className="py-14">
        <SampleLabel>Covers and sample pages are being produced</SampleLabel>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
          {books.map((b) => (
            <Link key={b.slug} href={`/books/${b.slug}`} className="group">
              <div className="flex aspect-[3/4] flex-col justify-between rounded-xl bg-[linear-gradient(160deg,#0a6fc9,#0b3a7e)] p-4 text-white shadow-lift transition group-hover:-translate-y-1">
                <p className="text-xs uppercase tracking-widest text-gold-light">Book {b.book_number}</p>
                <p className="font-display text-xl leading-tight">{b.title}</p>
                <p className="text-[0.65rem] text-platinum">Charm School Kids</p>
              </div>
              <p className="mt-3 font-bold group-hover:underline">{b.title}</p>
              <p className="text-sm text-ink-soft">{b.summary}</p>
            </Link>
          ))}
        </div>
      </Container>
    </>
  );
}

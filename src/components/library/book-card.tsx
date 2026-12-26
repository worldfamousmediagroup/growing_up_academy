import Link from "next/link";
import type { ShelfBook } from "@/lib/library-shelves";

/** A book's cover: the painted one, or a plain academy cover while the painting is not made yet. */
export function BookCover({ book, className = "" }: { book: Pick<ShelfBook, "cover" | "number" | "title">; className?: string }) {
  if (!book.cover) {
    return (
      <div aria-hidden="true" className={`flex aspect-square flex-col justify-between rounded-2xl bg-[linear-gradient(160deg,#0a6fc9,#0b3a7e)] p-4 text-white ${className}`}>
        <span className="text-xs font-bold uppercase tracking-widest text-gold-light">Book {book.number}</span>
        <span className="font-display text-2xl leading-tight">{book.title}</span>
        <span className="text-xs">Charm School Kids</span>
      </div>
    );
  }
  return (
    <div className={`@container relative aspect-square overflow-hidden rounded-2xl bg-gua-soft-blue ${className}`}>
      {/* A checked, private address, so not the image optimizer. The title is live text over the art. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={book.cover.src} alt={book.cover.alt} loading="lazy" decoding="async" className="size-full object-cover" />
      <span aria-hidden="true" className="absolute inset-x-0 top-[7%] text-center font-display font-bold leading-none text-white" style={{ fontSize: `${Math.min(12.5, 180 / book.title.length)}cqw`, WebkitTextStroke: "1.8cqw #102D80", paintOrder: "stroke fill" }}>
        {book.title}
      </span>
    </div>
  );
}

/** One book on a shelf. Locked books say so kindly: no prices in a child's area. */
export function BookCard({ book }: { book: ShelfBook }) {
  const label = book.access === "preview" && book.page === 0 ? "Read the first pages" : book.finished ? "Read it again" : book.page > 0 ? "Keep reading" : "Read this book";
  return (
    <article aria-label={book.title} className="gua-card flex h-full flex-col gap-3 p-4">
      <BookCover book={book} className={book.access === "locked" ? "opacity-60" : ""} />
      <div className="flex-1">
        <h3 className="text-[1.45rem] leading-tight">{book.title}</h3>
        <p className="mt-1 text-ink-soft">{book.summary}</p>
      </div>
      {book.isSample && <p className="w-fit rounded-full bg-sun/30 px-3 py-1 text-xs font-bold text-ink">Sample story</p>}
      {book.finished ? (
        <p className="font-bold text-green-900">⭐ Finished</p>
      ) : book.page > 0 ? (
        <div>
          <div className="gua-progress" aria-hidden="true"><span style={{ width: `${Math.round((book.page / Math.max(book.pages, 1)) * 100)}%` }} /></div>
          <p className="mt-1 text-sm font-bold text-ink-soft">Page {book.page} of {book.pages}</p>
        </div>
      ) : null}
      {book.pages === 0 ? (
        <p className="font-bold text-ink-soft">Coming soon</p>
      ) : book.access === "locked" ? (
        <p className="rounded-2xl bg-gua-soft-blue p-3 text-center font-bold text-navy">🔒 Ask your grown-up about this book</p>
      ) : (
        <Link href={`/student/book/${book.slug}`} className="gua-btn gua-btn-sm justify-center">{label}<span className="sr-only">: {book.title}</span></Link>
      )}
    </article>
  );
}

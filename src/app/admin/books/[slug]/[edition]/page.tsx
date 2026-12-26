import Link from "next/link";
import { AdminTitle } from "@/components/admin-ui";
import { BookPicture } from "@/components/storybook/picture";
import { bookFiles } from "@/lib/library";
import { pageContent, parasToText } from "@/lib/storybook";
import { PageForm } from "../../forms";
import { loadEdition } from "./load";

export const metadata = { title: "Edit a book's pages" };

export default async function BookPagesAdmin({ params }: { params: Promise<{ slug: string; edition: string }> }) {
  const { book, row, pages } = await loadEdition(params);
  return (
    <>
      <Link href={`/admin/books/${book.slug}`} className="font-bold text-royal">← {book.title}</Link>
      <AdminTitle title={`${book.title}: pages of edition ${row.number}`}>Change one page at a time. Activity questions come with the book file.</AdminTitle>
      <ul className="space-y-3">
        {pages.map((p) => {
          const parsed = pageContent.safeParse(p.content);
          if (!parsed.success) return <li key={p.id} className="gua-card p-4 font-bold text-red-700">Page {p.page_number} can&apos;t be read, so children don&apos;t see it.</li>;
          const c = parsed.data;
          return (
            <li key={p.id}>
              <details className="gua-card p-4">
                <summary className="min-h-10 cursor-pointer font-bold">Page {p.page_number}: {c.title}{c.activity ? ` (activity ${c.activity})` : ""}</summary>
                <div className="mt-3 grid gap-4 lg:grid-cols-2">
                  {c.picture ? <BookPicture files={bookFiles(book.slug, row.number)} picture={c.picture} square={p.layout === "certificate"} className="h-fit" /> : <p className="text-ink-soft">This page shows one of the book&apos;s activities.</p>}
                  <PageForm id={p.id} title={c.title ?? ""} text={c.paras ? parasToText(c.paras) : null} alt={c.picture?.alt ?? null} />
                </div>
              </details>
            </li>
          );
        })}
      </ul>
    </>
  );
}

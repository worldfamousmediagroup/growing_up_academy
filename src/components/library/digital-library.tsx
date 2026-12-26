import { TabHeader } from "@/components/gua/ui";
import type { IconName } from "@/components/gua/icons";
import { getPrograms, getStorybooks, isFlagOn } from "@/lib/catalog";
import { bookFiles, type BookAccess, type ReadingRow } from "@/lib/library";
import { shelves, type ShelfBook } from "@/lib/library-shelves";
import { getAdventure } from "@/lib/student";
import { createPublicClient } from "@/lib/supabase/server";
import { AllBooks } from "./all-books";
import { BookCard } from "./book-card";

/** Every live book as this child sees it: their place in it, and what their family's plan opens. */
export async function getShelfBooks(token: string): Promise<ShelfBook[]> {
  const db = createPublicClient();
  const [books, on, { data: access }, { data: reading }] = await Promise.all([
    getStorybooks(), isFlagOn("storybook_engine"), db.rpc("child_library", { token }), db.rpc("child_reading", { token }),
  ]);
  const opens = new Map(((access ?? []) as { id: string; access: BookAccess }[]).map((a) => [a.id, a.access]));
  const rows = new Map(((reading ?? []) as ReadingRow[]).map((r) => [r.storybook_id, r]));
  return books.map((b) => {
    const row = rows.get(b.id);
    return {
      id: b.id, slug: b.slug, number: b.book_number, title: b.title, summary: b.summary,
      cover: b.cover_file ? { src: `${bookFiles(b.slug, b.edition)}${b.cover_file}`, alt: b.cover_alt } : null,
      isSample: b.is_sample, ages: [b.age_min, b.age_max] as [number, number],
      courses: [...(b.program_slug ? [b.program_slug] : []), ...b.related_programs],
      releasedAt: b.released_at, access: opens.get(b.id) ?? "locked",
      page: row?.page_number ?? 0, pages: on ? b.page_count : 0, finished: row?.finished_this_edition ?? false, everFinished: row?.finished ?? false,
    };
  });
}

/** The Growing Up Academy Digital Library: a few chosen shelves, then every book. */
export async function DigitalLibrary({ token }: { token: string }) {
  const [books, adventure, programs, { data: certificates }] = await Promise.all([
    getShelfBooks(token), getAdventure(token), getPrograms(), createPublicClient().rpc("child_certificates", { token }),
  ]);
  const plan = (adventure?.items ?? []).filter((i) => i.kind === "storybook" && i.state !== "done").map((i) => i.href.replace("/student/book/", ""));
  const { continuing, recommended, fresh, finished } = shelves(books, plan, new Date());
  const earned = ((certificates ?? []) as { id: string; kind: string; title: string }[]).filter((c) => c.kind === "book");
  const top: [string, string, IconName, ShelfBook[]][] = [
    ["continue", "Continue Reading", "storybook", continuing],
    ["recommended", "Recommended for You", "star", recommended],
    ["new", "New Books", "books", fresh],
  ];
  const courses = programs.filter((p) => books.some((b) => b.courses.includes(p.slug))).map((p) => ({ slug: p.slug, name: p.name }));
  return (
    <div className="space-y-10">
      <p className="font-display text-xl text-navy">Growing Up Academy Digital Library</p>
      {top.filter(([, , , list]) => list.length > 0).map(([id, title, icon, list]) => (
        <section key={id} aria-labelledby={`shelf-${id}`}>
          <TabHeader icon={icon} id={`shelf-${id}`}>{title}</TabHeader>
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((b) => <li key={b.id}><BookCard book={b} /></li>)}
          </ul>
        </section>
      ))}
      <section aria-labelledby="shelf-all">
        <TabHeader icon="books" id="shelf-all">All Books</TabHeader>
        <AllBooks books={books} courses={courses} />
      </section>
      <section aria-labelledby="shelf-achievements">
        <TabHeader icon="trophy" id="shelf-achievements">Reading Achievements</TabHeader>
        <div className="gua-card space-y-3 p-5 text-xl">
          <p>{finished === 0 ? "Finish your first book to earn a star." : `You have finished ${finished} ${finished === 1 ? "book" : "books"}. That is ${finished} ${finished === 1 ? "star" : "stars"}!`}</p>
          {earned.length > 0 && (
            <ul className="space-y-2">{earned.map((c) => <li key={c.id}><b>📜 Certificate:</b> {c.title}</li>)}</ul>
          )}
        </div>
      </section>
    </div>
  );
}

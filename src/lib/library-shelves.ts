/**
 * Which book goes on which shelf of the Digital Library. Pure, so the choices
 * can be unit tested. A book shows on one top shelf at most; the full list
 * below always has every book.
 */
export type ShelfBook = {
  id: string;
  slug: string;
  number: number | null;
  title: string;
  summary: string;
  cover: { src: string; alt: string } | null;
  isSample: boolean;
  ages: [number, number];
  /** Slugs of the courses it belongs to. */
  courses: string[];
  releasedAt: string | null;
  access: "full" | "preview" | "locked";
  /** Reading so far in the edition on the shelf. Zero: not opened. */
  page: number;
  pages: number;
  finished: boolean;
  /** Finished in any edition. The star it earned is kept when a new edition arrives. */
  everFinished: boolean;
};

const NEW_FOR_DAYS = 60;

export function shelves(books: ShelfBook[], planSlugs: string[], now: Date) {
  const continuing = books.filter((b) => b.page > 0 && !b.finished && b.access !== "locked");
  const free = books.filter((b) => !continuing.includes(b) && !b.finished && b.access !== "locked");
  const planned = planSlugs.map((s) => free.find((b) => b.slug === s)).filter((b): b is ShelfBook => !!b);
  // Without a plan: the next book in the series.
  const recommended = (planned.length > 0 ? planned : free.slice(0, 1)).slice(0, 3);
  const since = now.getTime() - NEW_FOR_DAYS * 86_400_000;
  const fresh = books
    .filter((b) => b.releasedAt && Date.parse(b.releasedAt) >= since && !b.finished && !continuing.includes(b) && !recommended.includes(b))
    .sort((a, b) => Date.parse(b.releasedAt!) - Date.parse(a.releasedAt!))
    .slice(0, 3);
  return { continuing, recommended, fresh, finished: books.filter((b) => b.everFinished).length };
}

export const AGE_GROUPS: [string, number, number][] = [["Ages 5 to 7", 5, 7], ["Ages 8 to 10", 8, 10], ["Ages 11 to 13", 11, 13], ["Ages 14 and up", 14, 18]];

export type ShelfFilter = { course: string; age: string; mine: "all" | "mine" | "finished" };

export function filterBooks(books: ShelfBook[], f: ShelfFilter) {
  const group = AGE_GROUPS.find(([label]) => label === f.age);
  return books.filter(
    (b) =>
      (!f.course || b.courses.includes(f.course)) &&
      (!group || (b.ages[0] <= group[2] && b.ages[1] >= group[1])) &&
      (f.mine === "all" || (f.mine === "finished" ? b.finished : b.page > 0 || b.finished)),
  );
}

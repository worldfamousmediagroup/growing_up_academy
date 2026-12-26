"use client";

import { useState } from "react";
import { AGE_GROUPS, filterBooks, type ShelfBook, type ShelfFilter } from "@/lib/library-shelves";
import { BookCard } from "./book-card";

const MINE: [ShelfFilter["mine"], string][] = [["all", "All books"], ["mine", "My books"], ["finished", "Finished"]];

/** Every book, with three gentle ways to narrow the list. */
export function AllBooks({ books, courses }: { books: ShelfBook[]; courses: { slug: string; name: string }[] }) {
  const [filter, setFilter] = useState<ShelfFilter>({ course: "", age: "", mine: "all" });
  const list = filterBooks(books, filter);
  const select = "min-h-12 rounded-full border-[3px] border-gua-baby/80 bg-white px-4 text-lg font-bold text-navy";
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div role="group" aria-label="Which books" className="flex rounded-full bg-white p-1 shadow-card">
          {MINE.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={filter.mine === value} onClick={() => setFilter({ ...filter, mine: value })} className={`min-h-12 rounded-full px-4 text-lg font-bold ${filter.mine === value ? "bg-royal text-white" : "text-navy"}`}>
              {label}
            </button>
          ))}
        </div>
        {courses.length > 1 && (
          <select aria-label="Course" value={filter.course} onChange={(e) => setFilter({ ...filter, course: e.target.value })} className={select}>
            <option value="">Every course</option>
            {courses.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </select>
        )}
        <select aria-label="Age" value={filter.age} onChange={(e) => setFilter({ ...filter, age: e.target.value })} className={select}>
          <option value="">Every age</option>
          {AGE_GROUPS.map(([label]) => <option key={label}>{label}</option>)}
        </select>
      </div>
      <p role="status" className="sr-only">{list.length} {list.length === 1 ? "book" : "books"}</p>
      {list.length === 0 ? (
        <p className="gua-card p-6 text-center text-xl">{filter.mine === "all" ? "No books here yet. Try another choice!" : "Nothing here yet. Open a book and it will be waiting for you here."}</p>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((b) => <li key={b.id}><BookCard book={b} /></li>)}
        </ul>
      )}
    </div>
  );
}

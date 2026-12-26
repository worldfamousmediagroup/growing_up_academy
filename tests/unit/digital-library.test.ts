import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { editionState } from "@/lib/book-editions";
import { filterBooks, shelves, type ShelfBook } from "@/lib/library-shelves";
import { bookPackage, parasToText, parsePages, parseQuiz, textToParas } from "@/lib/storybook";

const dir = new URL("../../supabase/content/books/", import.meta.url);

describe.each(readdirSync(dir))("finished book %s", (file) => {
  const raw = JSON.parse(readFileSync(new URL(file, dir), "utf8"));
  const book = bookPackage.parse(raw);
  const pages = parsePages(book.pages.map((p, i) => ({ page_number: i + 1, layout: p.layout, content: p })));

  it("has its 40 pages in the agreed order, and every one can be read", () => {
    expect(pages).toHaveLength(40);
    const layouts = pages.map((p) => p.layout);
    expect(layouts.slice(0, 2)).toEqual(["intro", "intro"]);
    expect(layouts.slice(2, 32).every((l) => l === "story")).toBe(true);
    expect(layouts.slice(32)).toEqual(["activity", "activity", "activity", "activity", "activity", "challenge", "recap", "certificate"]);
  });
  it("describes every picture and leaves no build marks in the words", () => {
    for (const p of pages) {
      if (p.layout !== "activity") expect(p.content.picture!.alt.length, `page ${p.number}`).toBeGreaterThan(20);
      expect(parasToText((p.content.paras ?? []).map((runs) => runs.map((r) => ({ t: r.t })))), `page ${p.number}`).not.toMatch(/[{}|"]/);
    }
  });
  it("has five activities, each used once, with feedback for every choice", () => {
    const quizzes = book.activities.map((a, i) => parseQuiz({ id: `a${i}`, is_sample: false, ...a, config: a.config }));
    expect(quizzes).toHaveLength(5);
    expect(pages.flatMap((p) => p.content.activity ?? [])).toEqual([1, 2, 3, 4, 5]);
    for (const q of quizzes) {
      if (q?.type === "choose_illustration" || q?.type === "scenario") expect(q.config.options.every((o) => o.response)).toBe(true);
    }
  });
  it("comes back unchanged from the page editor", () => {
    for (const p of pages.filter((x) => x.layout === "story")) expect(textToParas(parasToText(p.content.paras!)), `page ${p.number}`).toEqual(p.content.paras);
  });
});

describe("book files that are not finished", () => {
  const good = JSON.parse(readFileSync(new URL("the-first-class.json", dir), "utf8"));
  it("are refused without a picture, with a missing activity or with an odd file name", () => {
    expect(bookPackage.safeParse({ ...good, pages: [{ layout: "story", title: "No picture", paras: [[{ t: "Hi" }]] }] }).success).toBe(false);
    expect(bookPackage.safeParse({ ...good, activities: good.activities.slice(0, 4) }).success).toBe(false);
    expect(bookPackage.safeParse({ ...good, cover: { file: "../cover.webp", alt: "x" } }).success).toBe(false);
  });
});

const base: ShelfBook = {
  id: "1", slug: "one", number: 1, title: "One", summary: "", cover: null, isSample: false, ages: [7, 13], courses: ["charm-school"],
  releasedAt: null, access: "full", page: 0, pages: 40, finished: false, everFinished: false,
};
const now = new Date("2026-12-26T12:00:00Z");

describe("library shelves", () => {
  const two = { ...base, id: "2", slug: "two" };
  it("put a started book first and recommend the plan's book, never a locked one", () => {
    const s = shelves([{ ...base, page: 5 }, two, { ...base, id: "3", slug: "three", access: "locked" as const }], ["three", "two"], now);
    expect(s.continuing.map((b) => b.slug)).toEqual(["one"]);
    expect(s.recommended.map((b) => b.slug)).toEqual(["two"]);
  });
  it("show new books for sixty days", () => {
    const s = shelves([base, { ...two, releasedAt: "2026-12-01T00:00:00Z" }, { ...base, id: "4", slug: "old", releasedAt: "2026-01-01T00:00:00Z" }], [], now);
    expect(s.fresh.map((b) => b.slug)).toEqual(["two"]);
  });
  it("narrow by course, age and reading", () => {
    const all = [base, { ...two, courses: ["money-masters"], ages: [14, 18] as [number, number], finished: true }];
    const f = { course: "", age: "", mine: "all" as const };
    expect(filterBooks(all, { ...f, course: "money-masters" })).toHaveLength(1);
    expect(filterBooks(all, { ...f, age: "Ages 8 to 10" }).map((b) => b.slug)).toEqual(["one"]);
    expect(filterBooks(all, { ...f, mine: "finished" }).map((b) => b.slug)).toEqual(["two"]);
  });
});

describe("edition state", () => {
  it("follows the approval and the release date", () => {
    expect(editionState({ approved_at: null, publish_at: null }, now)).toBe("draft");
    expect(editionState({ approved_at: "2026-12-26T00:00:00Z", publish_at: "2026-12-27T00:00:00Z" }, now)).toBe("scheduled");
    expect(editionState({ approved_at: "2026-12-26T00:00:00Z", publish_at: "2026-12-26T00:00:00Z" }, now)).toBe("published");
  });
});

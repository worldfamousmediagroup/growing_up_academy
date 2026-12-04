import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { pageContent, pageScript, parsePages, parseQuiz, stableShuffle } from "@/lib/storybook";

const CREW = ["ms-grace", "jordan", "maya", "cameron", "sofia", "elijah"];
const SLUGS = ["the-first-class", "a-seat-at-the-table", "a-heart-of-gold", "confidence-with-class", "leaders-of-tomorrow"];
const BADGES = ["manners", "dining", "golden-heart", "respect", "responsibility", "confidence", "integrity", "gratitude", "self-control", "leadership"];

describe.each(SLUGS)("sample book %s", (slug) => {
  const book = JSON.parse(readFileSync(new URL(`../../supabase/content/${slug}.json`, import.meta.url), "utf8"));
  const rows = book.pages.map((p: Record<string, unknown>, i: number) => ({ page_number: i + 1, layout: (p.layout as string) ?? "story", content: p }));
  const pages = parsePages(rows);

  it("every page matches the reader's schema", () => {
    for (const row of rows) expect(pageContent.safeParse(row.content).success, `page ${row.page_number}`).toBe(true);
    expect(pages).toHaveLength(rows.length);
  });
  it("has two intro pages, thirty story pages and a challenge page", () => {
    expect(pages.filter((p) => p.layout === "intro")).toHaveLength(2);
    expect(pages.filter((p) => p.layout === "story")).toHaveLength(30);
    expect(pages.at(-1)?.layout).toBe("challenge");
  });
  it("uses only Charm Crew characters", () => {
    for (const p of pages) {
      for (const slug of p.content.cast) expect(CREW).toContain(slug);
      for (const l of p.content.lines) expect(CREW).toContain(l.speaker);
    }
  });
  it("has decision moments with exactly one most considerate choice and an explanation", () => {
    const decisions = pages.filter((p) => p.content.decision);
    expect(decisions.length).toBeGreaterThanOrEqual(3);
    for (const p of decisions) {
      expect(p.content.decision!.choices.filter((c) => c.best)).toHaveLength(1);
      expect(p.content.decision!.why.length).toBeGreaterThan(10);
    }
  });
  it("links its challenge page to a real handbook challenge", () => {
    const link = pages.at(-1)!.content.achievement!;
    expect(BADGES).toContain(link.badge);
    expect(link.number).toBeGreaterThanOrEqual(1);
  });
  it("is labeled as sample text", () => {
    expect(book.status_note).toMatch(/^SAMPLE/);
  });
  it("has five visual quizzes that all parse", () => {
    const quizzes = book.quizzes.map((q: Record<string, unknown>, i: number) => parseQuiz({ id: `q${i}`, is_sample: true, ...(q as object) } as never));
    expect(quizzes).toHaveLength(5);
    expect(quizzes.every(Boolean)).toBe(true);
  });
  it("builds a narration script in reading order with speaker names", () => {
    const withLines = pages.find((p) => p.content.lines.length > 1)!;
    const script = pageScript(withLines.content, { cameron: "Cameron", elijah: "Elijah" });
    expect(script[0].speaker).toBeNull();
    expect(script.slice(1).every((s) => s.speaker)).toBe(true);
  });
});

describe("content safety nets", () => {
  it("drops a page that does not match the schema instead of breaking the reader", () => {
    const pages = parsePages([
      { page_number: 2, layout: "story", content: { narration: "ok" } },
      { page_number: 1, layout: "story", content: { lines: [{ speaker: "", text: "" }] } },
    ]);
    expect(pages.map((p) => p.number)).toEqual([2]);
  });
  it("refuses a decision with two best choices", () => {
    const bad = { decision: { prompt: "?", why: "because", choices: [{ text: "a", best: true, response: "r" }, { text: "b", best: true, response: "r" }] } };
    expect(pageContent.safeParse(bad).success).toBe(false);
  });
  it("refuses an unknown quiz type", () => {
    expect(parseQuiz({ id: "x", type: "memory", title: "t", prompt: "p", config: {}, is_sample: true })).toBeNull();
  });
  it("shuffles the same way every time and never in the answer order", () => {
    const steps = ["a", "b", "c", "d"];
    expect(stableShuffle(steps, "seed")).toEqual(stableShuffle(steps, "seed"));
    for (const seed of ["1", "2", "3", "x", "y", "z"]) expect(stableShuffle(steps, seed)).not.toEqual(steps);
    expect([...stableShuffle(steps, "seed")].sort()).toEqual(steps);
  });
});

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseQuiz } from "@/lib/storybook";

/** Every lesson is taught first and ends with a five-question quiz (Jay's choice, 2026-12-06). */
type RawQuiz = { type: string; title: string; prompt: string; config: unknown };
type Lesson = { slug: string; quiz: RawQuiz; more_quizzes?: RawQuiz[] };

const dir = join(__dirname, "../../supabase/content");
const programs = readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .map((f) => ({ file: f, data: JSON.parse(readFileSync(join(dir, f), "utf8")) as { courses?: { lessons: Lesson[] }[] } }))
  .filter((p) => Array.isArray(p.data.courses));
const lessons = programs.flatMap((p) => p.data.courses!.flatMap((c) => c.lessons.map((l) => ({ program: p.file, lesson: l }))));

describe("end-of-lesson quizzes", () => {
  it("covers every program lesson", () => {
    expect(programs.length).toBeGreaterThanOrEqual(22);
    expect(lessons.length).toBeGreaterThanOrEqual(180);
  });

  it("gives every lesson exactly five quiz questions that the app can show", () => {
    for (const { program, lesson } of lessons) {
      const all = [lesson.quiz, ...(lesson.more_quizzes ?? [])];
      expect(all, `${program} ${lesson.slug}`).toHaveLength(5);
      all.forEach((q, i) => {
        expect(parseQuiz({ id: `${lesson.slug}-${i}`, ...q, is_sample: true }), `${program} ${lesson.slug} #${i + 1} ${q.title}`).not.toBeNull();
      });
    }
  });

  it("gives the Charm School sample lessons five questions each too", () => {
    const charm = JSON.parse(readFileSync(join(dir, "first-impressions-quizzes.json"), "utf8")) as { lessons: Record<string, RawQuiz[]> };
    expect(Object.keys(charm.lessons).sort()).toEqual(["hello-and-welcome", "introducing-yourself", "the-magic-words"]);
    for (const [slug, quizzes] of Object.entries(charm.lessons)) {
      expect(quizzes, slug).toHaveLength(5);
      quizzes.forEach((q, i) => expect(parseQuiz({ id: `${slug}-${i}`, ...q, is_sample: true }), `${slug} ${q.title}`).not.toBeNull());
    }
  });

  it("gives each question in a lesson its own title", () => {
    for (const { lesson } of lessons) {
      const titles = [lesson.quiz, ...(lesson.more_quizzes ?? [])].map((q) => q.title.toLowerCase().replace(/\?$/, ""));
      expect(new Set(titles).size, lesson.slug).toBe(titles.length);
    }
  });

  it("does not always put the right answer first in the new picture questions", () => {
    const firsts = lessons
      .flatMap(({ lesson }) => lesson.more_quizzes ?? [])
      .filter((q) => q.type === "choose_illustration" || q.type === "spot_the_mistake")
      .map((q) => (q.config as { options: { correct: boolean }[] }).options.findIndex((o) => o.correct) === 0);
    expect(firsts.filter(Boolean).length / firsts.length).toBeLessThan(0.6);
  });
});

import { describe, expect, it } from "vitest";
import raw from "../../supabase/content/confidence-academy.json";
import { contentBody } from "@/lib/content";
import { parseQuiz } from "@/lib/storybook";

type Lesson = { slug: string; body: { type: string; text: string }[]; quiz: { type: string; title: string; prompt: string; config: unknown } };
const content = raw as unknown as { program: string; courses: { slug: string; lessons: Lesson[] }[]; badge: { slug: string; challenges: string[][] } };
const lessons = content.courses.flatMap((c) => c.lessons);

describe("Confidence Academy sample content", () => {
  it("has three courses and ten lessons, all labeled as samples", () => {
    expect(content.program).toBe("confidence-academy");
    expect(content.courses).toHaveLength(3);
    expect(lessons).toHaveLength(10);
    for (const l of lessons) expect(l.body[0].text.startsWith("SAMPLE LESSON."), l.slug).toBe(true);
  });
  it("covers the brief's topics", () => {
    const slugs = lessons.map((l) => l.slug).join(" ");
    for (const topic of ["introducing-yourself", "speaking", "asking-for-help", "criticism", "fears", "standing-up"]) expect(slugs).toContain(topic);
  });
  it("every lesson body and picture game matches the app's schemas", () => {
    for (const l of lessons) {
      expect(contentBody.safeParse(l.body).success, l.slug).toBe(true);
      expect(parseQuiz({ id: l.slug, title: l.quiz.title, prompt: l.quiz.prompt, type: l.quiz.type, config: l.quiz.config, is_sample: true }), l.slug).not.toBeNull();
    }
  });
  it("has ten challenges with instructions and a reflection question", () => {
    expect(content.badge.slug).toBe("confidence-academy");
    expect(content.badge.challenges).toHaveLength(10);
    for (const [title, instructions, prompt] of content.badge.challenges) expect(title && instructions && prompt).toBeTruthy();
  });
  it("standing up for yourself always points to a trusted grown-up", () => {
    const lesson = lessons.find((l) => l.slug === "standing-up-for-yourself")!;
    expect(JSON.stringify(lesson)).toMatch(/trusted grown-up/);
  });
});

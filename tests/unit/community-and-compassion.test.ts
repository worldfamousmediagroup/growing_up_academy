import { describe, expect, it } from "vitest";
import raw from "../../supabase/content/community-and-compassion.json";
import { contentBody } from "@/lib/content";
import { parseQuiz } from "@/lib/storybook";

type Lesson = { slug: string; body: { type: string; text: string }[]; quiz: { type: string; title: string; prompt: string; config: unknown } };
const content = raw as unknown as { program: string; courses: { slug: string; lessons: Lesson[] }[]; badge: { slug: string; challenges: string[][] } };
const lessons = content.courses.flatMap((c) => c.lessons);

describe("Community and Compassion sample content", () => {
  it("has three courses and ten lessons, all labeled as samples", () => {
    expect(content.program).toBe("community-and-compassion");
    expect(content.courses).toHaveLength(3);
    expect(lessons).toHaveLength(10);
    for (const l of lessons) expect(l.body[0].text.startsWith("SAMPLE LESSON."), l.slug).toBe(true);
  });
  it("covers the brief's topics", () => {
    const text = JSON.stringify(lessons).toLowerCase();
    for (const topic of ["volunteer", "generos", "recycl", "thankful", "different", "community helper"]) expect(text).toContain(topic);
  });
  it("every lesson body and picture game matches the app's schemas", () => {
    for (const l of lessons) {
      expect(contentBody.safeParse(l.body).success, l.slug).toBe(true);
      expect(parseQuiz({ id: l.slug, title: l.quiz.title, prompt: l.quiz.prompt, type: l.quiz.type, config: l.quiz.config, is_sample: true }), l.slug).not.toBeNull();
    }
  });
  it("has ten challenges with instructions and a reflection question", () => {
    expect(content.badge.slug).toBe("community-and-compassion");
    expect(content.badge.challenges).toHaveLength(10);
    for (const [title, instructions, prompt] of content.badge.challenges) expect(title && instructions && prompt).toBeTruthy();
  });
  it("children give things away or volunteer only with a grown-up", () => {
    const giving = lessons.find((l) => l.slug === "giving-and-sharing")!;
    expect(JSON.stringify(giving)).toMatch(/ask a grown-up/i);
    const volunteering = JSON.stringify(lessons.find((l) => l.slug === "volunteering-together"));
    expect(volunteering).toMatch(/with a grown-up/i);
    for (const [title, instructions] of content.badge.challenges.filter(([t]) => /volunteer|give/i.test(t))) expect(instructions, title).toMatch(/grown-up/);
  });
  it("tells children never to touch wild animals", () => {
    expect(JSON.stringify(lessons)).toMatch(/never touch a wild animal/i);
  });
});

import { describe, expect, it } from "vitest";
import raw from "../../supabase/content/young-entrepreneurs.json";
import { contentBody } from "@/lib/content";
import { parseQuiz } from "@/lib/storybook";

type Lesson = { slug: string; body: { type: string; text: string }[]; quiz: { type: string; title: string; prompt: string; config: unknown } };
const content = raw as unknown as { program: string; courses: { slug: string; lessons: Lesson[] }[]; badge: { slug: string; challenges: string[][] } };
const lessons = content.courses.flatMap((c) => c.lessons);

describe("Young Entrepreneurs sample content", () => {
  it("has three courses and ten lessons, all labeled as samples", () => {
    expect(content.program).toBe("young-entrepreneurs");
    expect(content.courses).toHaveLength(3);
    expect(lessons).toHaveLength(10);
    for (const l of lessons) expect(l.body[0].text.startsWith("SAMPLE LESSON."), l.slug).toBe(true);
  });
  it("covers the brief's topics", () => {
    const text = JSON.stringify(lessons).toLowerCase();
    for (const topic of ["problem", "idea", "revenue", "cost", "profit", "customer", "plan"]) expect(text).toContain(topic);
  });
  it("every lesson body and picture game matches the app's schemas", () => {
    for (const l of lessons) {
      expect(contentBody.safeParse(l.body).success, l.slug).toBe(true);
      expect(parseQuiz({ id: l.slug, title: l.quiz.title, prompt: l.quiz.prompt, type: l.quiz.type, config: l.quiz.config, is_sample: true }), l.slug).not.toBeNull();
    }
  });
  it("has ten challenges with instructions and a reflection question", () => {
    expect(content.badge.slug).toBe("young-entrepreneurs");
    expect(content.badge.challenges).toHaveLength(10);
    for (const [title, instructions, prompt] of content.badge.challenges) expect(title && instructions && prompt).toBeTruthy();
  });
  it("selling always happens with a trusted grown-up", () => {
    expect(JSON.stringify(lessons.find((l) => l.slug === "selling-safely"))).toMatch(/trusted grown-up/);
    const run = content.badge.challenges.find(([t]) => /mini business/i.test(t))!;
    expect(run.join(" ")).toMatch(/grown-up/);
  });
  it("business math uses pretend coins, not real money", () => {
    for (const slug of ["money-in-money-out", "what-is-profit", "setting-a-price"]) {
      expect(JSON.stringify(lessons.find((l) => l.slug === slug))).not.toMatch(/\$|dollar/i);
    }
  });
});

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { contentBody, parseEditorText, toEditorText } from "@/lib/content";
import { HOW_DONE, readHowDone } from "@/lib/learning-profile";
import { localDay, moveStep, progressLine, readChildRoutines, routineFromForm, routineInput, TEMPLATES } from "@/lib/routines";
import { parseQuiz } from "@/lib/storybook";

const content = (slug: string) => JSON.parse(readFileSync(join(__dirname, "../../supabase/content", `${slug}.json`), "utf8"));
const COURSES = ["my-everyday-life", "social-stars", "understanding-my-feelings", "focus-and-flourish", "confidence-without-limits", "my-money-journey", "communication-champions", "safe-and-strong", "my-sensory-toolkit", "my-path-to-independence"];

const form = (entries: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) f.append(k, v);
  return f;
};

describe("Every Ability course content", () => {
  for (const slug of COURSES) {
    const prog = content(slug);
    it(`${slug}: every lesson, simpler version and quiz is valid`, () => {
      expect(prog.status_note).toMatch(/DRAFT/);
      expect(prog.courses.length).toBe(2);
      for (const course of prog.courses) {
        expect(course.lessons.length).toBe(3);
        for (const lesson of course.lessons) {
          expect(contentBody.safeParse(lesson.body).success, lesson.slug).toBe(true);
          expect(contentBody.safeParse(lesson.simple).success, lesson.slug).toBe(true);
          expect(lesson.simple.length).toBeLessThan(lesson.body.length);
          expect(JSON.stringify(lesson.body[0])).toMatch(/DRAFT/);
          expect(parseQuiz({ id: "x", ...lesson.quiz, is_sample: true }), lesson.slug).not.toBeNull();
          expect(["reading", "story"]).toContain(lesson.kind);
        }
      }
    });
  }

  it("has social stories, and never asks for eye contact", () => {
    const all = COURSES.flatMap((s) => content(s).courses.flatMap((c: { lessons: { kind: string; body: unknown }[] }) => c.lessons));
    expect(all.filter((l) => l.kind === "story").length).toBeGreaterThanOrEqual(6);
    const text = JSON.stringify(all).toLowerCase();
    expect(text).not.toMatch(/look (me|them|him|her) in the eye|make eye contact/);
    expect(text).toMatch(/do not have to look into someone's eyes/);
  });

  it("the handbook has ten badges of ten, separate from Charm School", () => {
    const hb = content("every-ability-handbook");
    expect(hb.slug).toBe("every-ability-handbook");
    expect(hb.badges.map((b: { slug: string }) => b.slug)).toEqual([
      "everyday-champion", "social-star", "emotional-explorer", "focus-and-flourish-badge", "confidence-without-limits-badge",
      "money-explorer-badge", "communication-champion-badge", "safe-and-strong-badge", "sensory-awareness-badge", "independence-explorer-badge",
    ]);
    for (const b of hb.badges) {
      expect(b.challenges).toHaveLength(10);
      for (const [title, instructions, prompt] of b.challenges) {
        expect(title.length).toBeGreaterThan(3);
        expect(instructions.length).toBeGreaterThan(10);
        expect(prompt).toMatch(/\?$/);
      }
    }
  });
});

describe("picture blocks and many-good-answer quizzes", () => {
  it("round-trips picture steps through the editor text", () => {
    const blocks = parseEditorText("Hello.\n\nPicture: 🪥 Brush your teeth.\n\nTip: Go slowly.");
    expect(blocks[1]).toEqual({ type: "picture", icon: "🪥", text: "Brush your teeth." });
    expect(parseEditorText(toEditorText(blocks))).toEqual(blocks);
  });

  it("accepts a scenario with several good answers and refuses one with none", () => {
    const ok = parseQuiz({ id: "q", type: "scenario", title: "T", prompt: "P", is_sample: true,
      config: { options: [{ icon: "✋", label: "A", good: true }, { icon: "🃏", label: "B", good: true }], explanation: "E" } });
    expect(ok?.type).toBe("scenario");
    const none = parseQuiz({ id: "q", type: "scenario", title: "T", prompt: "P", is_sample: true,
      config: { options: [{ icon: "✋", label: "A", good: false }, { icon: "🃏", label: "B", good: false }], explanation: "E" } });
    expect(none).toBeNull();
  });
});

describe("routines", () => {
  it("templates are valid and include First–Then", () => {
    for (const t of TEMPLATES) {
      expect(routineInput.safeParse({ kind: t.kind, title: t.title, steps: t.steps, read_aloud: true, minutes_per_step: null, template: t.slug }).success).toBe(true);
    }
    expect(TEMPLATES.find((t) => t.kind === "first_then")?.steps).toHaveLength(2);
  });

  it("reads the builder form and refuses broken input", () => {
    const good = routineFromForm(form({ kind: "routine", title: "Morning", steps: JSON.stringify([{ icon: "⏰", label: "Wake up" }]), read_aloud: "on", minutes_per_step: "5" }));
    expect(good.success && good.data).toMatchObject({ kind: "routine", read_aloud: true, minutes_per_step: 5, template: null });
    expect(routineFromForm(form({ kind: "first_then", title: "FT", steps: JSON.stringify([{ icon: "⏰", label: "One" }]) })).success).toBe(false);
    expect(routineFromForm(form({ kind: "routine", title: "X", steps: "not json" })).success).toBe(false);
    expect(routineFromForm(form({ kind: "routine", title: "", steps: JSON.stringify([{ icon: "⏰", label: "A" }]) })).success).toBe(false);
    expect(routineFromForm(form({ kind: "routine", title: "X", steps: JSON.stringify([{ icon: "⏰", label: "   " }]) })).success).toBe(false);
  });

  it("moves steps without dragging", () => {
    expect(moveStep(["a", "b", "c"], 1, -1)).toEqual(["b", "a", "c"]);
    expect(moveStep(["a", "b", "c"], 2, 1)).toEqual(["a", "b", "c"]);
  });

  it("reads the child's routines defensively", () => {
    const rows = readChildRoutines([
      { id: "1", kind: "first_then", title: "FT", steps: [{ icon: "🪥", label: "Brush" }, { icon: "⭐", label: "Play" }], read_aloud: true, minutes_per_step: null, done: [0, "x"] },
      { id: "2", title: "Broken", steps: "nope" },
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0].done).toEqual([0]);
    expect(readChildRoutines(null)).toEqual([]);
  });

  it("uses supportive progress words and the device's own date", () => {
    expect(progressLine(0, 3)).toBe("Ready when you are.");
    expect(progressLine(3, 3)).toMatch(/All done/);
    expect(progressLine(1, 3)).toMatch(/own pace/);
    expect(localDay(new Date(2026, 11, 4, 23, 30))).toBe("2026-12-04");
  });
});

describe("how a challenge was done", () => {
  it("keeps only known supports", () => {
    expect(readHowDone(["independently", "caregiver_help", "magic"])).toEqual(["independently", "caregiver_help"]);
    expect(HOW_DONE).toContain("assistive_technology");
  });
});

describe("Every Ability Phase Three safety rules", () => {
  const text = (slug: string) => JSON.stringify(content(slug)).toLowerCase();
  it("money lessons use pretend money only", () => {
    expect(text("my-money-journey")).toMatch(/pretend/);
  });
  it("safety lessons say children can say no to unsafe requests, even from adults", () => {
    expect(text("safe-and-strong")).toMatch(/even (to|from) (a )?grown-ups?/);
  });
  it("the sensory course never calls every disability a superpower", () => {
    expect(text("my-sensory-toolkit")).not.toMatch(/superpower/);
  });
  it("no course mentions a diagnosis or compares children", () => {
    for (const slug of COURSES) expect(text(slug)).not.toMatch(/diagnos|better than (other|your) (kids|children|classmates)/);
  });
});

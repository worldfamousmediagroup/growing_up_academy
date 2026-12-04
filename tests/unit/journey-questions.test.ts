import { describe, expect, it } from "vitest";
import { bank } from "@/lib/journey/bank";
import { deepSkills, isAskable, skillWording, standardSkills, validGoals } from "@/lib/journey/questions";

const ctx = (over: Partial<{ age: number; goals: string[]; interests: string[] }> = {}) => ({ age: 9, goals: [], interests: [], ...over });

describe("question bank", () => {
  it("is labeled sample wording", () => {
    expect(bank.status_note).toMatch(/SAMPLE/);
  });
  it("covers categories A to N with unique skill keys", () => {
    expect(bank.categories.map((c) => c.letter).join("")).toBe("ABCDEFGHIJKLMN");
    const keys = bank.categories.flatMap((c) => c.skills.map((s) => `${c.key}/${s.key}`));
    expect(new Set(keys).size).toBe(keys.length);
  });
  it("links every skill, goal and catalog tag to a known objective", () => {
    const known = new Set(bank.objectives.map((o) => o.key));
    for (const c of bank.categories) for (const s of c.skills) for (const o of s.objectives) expect(known).toContain(o);
    for (const g of bank.goals) for (const o of g.objectives) expect(known).toContain(o);
    for (const p of Object.values(bank.catalog.programs)) for (const o of p.objectives) expect(known).toContain(o);
  });
  it("offers the brief's 20 goals, up to 5 at a time, and the 8-answer scale", () => {
    expect(bank.goals).toHaveLength(20);
    expect(bank.max_goals).toBe(5);
    expect(bank.skill_scale.map((s) => s.label)).toContain("Has not had a chance to practice yet");
    expect(bank.skill_scale).toHaveLength(8);
  });
  it("never asks for a diagnosis", () => {
    expect(JSON.stringify(bank)).not.toMatch(/diagnos|disabilit|disorder|autis|adhd/i);
  });
});

describe("conditional questions", () => {
  it("keeps the standard flow short and focused on chosen goals", () => {
    const skills = standardSkills(bank, ctx({ goals: ["sharing", "dining-etiquette", "financial-literacy"] }));
    expect(skills.length).toBeGreaterThan(3);
    expect(skills.length).toBeLessThanOrEqual(15);
    const cats = new Set(skills.map((s) => s.category.key));
    expect(cats).toContain("generosity");
    expect(cats).toContain("money");
    expect(cats).not.toContain("digital");
  });
  it("shows one skill per category when no goals are chosen", () => {
    const skills = standardSkills(bank, ctx());
    expect(new Set(skills.map((s) => s.category.key)).size).toBe(skills.length);
  });
  it("shows Preparation for Adulthood only from age 14", () => {
    expect(deepSkills(bank, ctx({ age: 13 })).some((s) => s.category.key === "adulthood")).toBe(false);
    expect(deepSkills(bank, ctx({ age: 14 })).some((s) => s.category.key === "adulthood")).toBe(true);
  });
  it("shows password questions at 10+ or for gamers", () => {
    expect(isAskable(bank, "password-safety", ctx({ age: 8 }))).toBe(false);
    expect(isAskable(bank, "password-safety", ctx({ age: 8, interests: ["video-games"] }))).toBe(true);
    expect(isAskable(bank, "password-safety", ctx({ age: 10 }))).toBe(true);
  });
  it("shows budgeting at 10+ or when financial literacy is a goal", () => {
    expect(isAskable(bank, "budgeting", ctx({ age: 7 }))).toBe(false);
    expect(isAskable(bank, "budgeting", ctx({ age: 7, goals: ["financial-literacy"] }))).toBe(true);
  });
  it("uses older wording from age 10", () => {
    const s = bank.categories[0].skills[0];
    expect(skillWording(s, 8)).toBe("Says please and thank you");
    expect(skillWording(s, 12)).not.toBe("Says please and thank you");
  });
  it("rejects unknown keys and keeps at most 5 goals", () => {
    expect(isAskable(bank, "made-up", ctx())).toBe(false);
    expect(validGoals(bank, ["sharing", "sharing", "nope", "gratitude", "confidence", "leadership", "organization", "independence"])).toEqual([
      "sharing", "gratitude", "confidence", "leadership", "organization",
    ]);
  });
});

describe("keys", () => {
  it("skill keys are unique across the whole bank (the database requires it)", () => {
    const keys = bank.categories.flatMap((c) => c.skills.map((s) => s.key));
    expect(new Set(keys).size).toBe(keys.length);
  });
});

import { describe, expect, it } from "vitest";
import { bank, definitions } from "@/lib/journey/bank";
import { childView, explainProgram, listWords, normalizedWeights, recommend, type Program } from "@/lib/journey/engine";
import { catalog, child } from "./journey-fixture";

const defs = definitions();
const { programs, items } = catalog();
const run = (over: Parameters<typeof child>[0], p: Program[] = programs, i = items) => recommend(defs, child(over), p, i);

describe("weights", () => {
  it("starts at the brief's 40/25/20/10/5 and normalizes to 1", () => {
    expect(bank.rules.weights).toEqual({ priorities: 40, practice: 25, readiness: 20, interests: 10, engagement: 5 });
    const w = normalizedWeights(bank.rules.weights);
    expect(Object.values(w).reduce((a, b) => a + b, 0)).toBeCloseTo(1);
    expect(w.priorities).toBeCloseTo(0.4);
  });
  it("refuses all-zero weights", () => {
    expect(() => normalizedWeights({ priorities: 0, practice: 0, readiness: 0, interests: 0, engagement: 0 })).toThrow();
  });
});

describe("explanations", () => {
  it("matches the brief's example wording", () => {
    expect(explainProgram("Charm School", "Maya", ["sharing", "generosity", "dining etiquette"], [], false)).toBe(
      "We recommend Charm School because you selected sharing, generosity and dining etiquette as important goals.",
    );
  });
  it("joins words naturally", () => {
    expect(listWords(["a"])).toBe("a");
    expect(listWords(["a", "b"])).toBe("a and b");
  });
});

describe("recommendations", () => {
  it("recommends Charm School first for sharing, generosity and dining goals, with a reason", () => {
    const plan = run({ goals: ["sharing", "generosity", "dining-etiquette"], interests: ["cooking"] });
    expect(plan.programs[0].program).toBe("charm-school");
    expect(plan.programs[0].reason).toContain("you selected sharing, generosity and dining etiquette");
    expect(plan.programs[0].reason).toContain("Maya loves cooking");
    for (const p of plan.programs) expect(p.reason).toMatch(/^We (recommend|suggest) /);
  });

  it("never picks more than three programs and always covers the top goal", () => {
    const plan = run({ goals: ["personal-safety", "financial-literacy", "healthy-routines", "frustration", "confidence"] });
    expect(plan.programs.length).toBeLessThanOrEqual(3);
    expect(plan.programs.some((p) => p.goals.includes("personal-safety"))).toBe(true);
  });

  it("is deterministic", () => {
    const over = { goals: ["confidence", "friendships"], interests: ["sports"] };
    expect(run(over)).toEqual(run(over));
  });

  it("eligibility beats score: programs outside the child's division are never picked", () => {
    const plan = run({ goals: ["digital-safety", "entrepreneurship", "leadership"], age: 8, division: "junior" });
    for (const p of plan.programs) expect(["digital-citizenship", "young-entrepreneurs", "leadership-academy"]).not.toContain(p.program);
    const older = run({ goals: ["digital-safety"], age: 11, division: "intermediate" });
    expect(older.programs[0].program).toBe("digital-citizenship");
  });

  it("never recommends unpublished, unreleased or hidden programs", () => {
    const changed = programs.map((p) =>
      p.slug === "charm-school" ? { ...p, published: false } : p.slug === "money-masters" ? { ...p, release_state: "coming_later" as const } : p,
    );
    const plan = run({ goals: ["dining-etiquette", "financial-literacy"] }, changed);
    const slugs = plan.programs.map((p) => p.program);
    expect(slugs).not.toContain("charm-school");
    expect(slugs).not.toContain("money-masters");
    expect(plan.items.some((i) => i.program === "money-masters" && i.kind === "lesson")).toBe(false);
    expect(plan.coming_soon.map((c) => c.program)).toContain("money-masters");
    expect(plan.coming_soon.map((c) => c.program)).not.toContain("preparing-for-life");
  });

  it("recommends nothing without active parental consent", () => {
    const plan = run({ goals: ["sharing"], consent_active: false });
    expect(plan.programs).toEqual([]);
    expect(plan.items.filter((i) => i.kind !== "welcome")).toEqual([]);
  });

  it("skips timed games when No timers is on", () => {
    const withTimers = run({ goals: ["dining-etiquette"] });
    const noTimers = run({ goals: ["dining-etiquette"], comfort: ["no-timers"] });
    expect(withTimers.items.some((i) => i.key === "game/table-setting")).toBe(true);
    expect(noTimers.items.some((i) => i.key === "game/table-setting")).toBe(false);
  });

  it("does not repeat lessons the child already finished", () => {
    const first = run({ goals: ["financial-literacy"] });
    const done = first.items.filter((i) => i.kind === "lesson").slice(0, 3).map((i) => i.key);
    const again = run({ goals: ["financial-literacy"], completed: done });
    for (const k of done) expect(again.items.some((i) => i.key === k)).toBe(false);
  });

  it("raises a program when the parent asked for more practice in its area", () => {
    const base = run({ goals: ["confidence", "friendships"] });
    const practice = run({
      goals: ["confidence", "friendships"],
      skills: { "makes-friends": { answer: "confident", more_practice: true }, "respects-boundaries": { answer: "learning" } },
    });
    const score = (plan: typeof base, slug: string) => plan.programs.find((p) => p.program === slug)?.score ?? 0;
    expect(score(practice, "friendships-and-relationships")).toBeGreaterThan(score(base, "friendships-and-relationships"));
  });

  it("treats doing a skill with accommodations as doing it, not as a gap", () => {
    const accommodated = run({ goals: ["independence"], skills: { "gets-dressed": { answer: "regular_support", accommodated: true } } });
    const support = run({ goals: ["independence"], skills: { "gets-dressed": { answer: "regular_support" } } });
    const f = (p: typeof support) => p.programs.find((x) => x.program === "everyday-independence")!.factors.practice;
    expect(f(accommodated)).toBeLessThan(f(support));
  });

  it("never recommends for an area marked Not applicable everywhere", () => {
    const plan = run({
      goals: ["dining-etiquette"],
      skills: { "table-manners": { answer: "not_applicable" } },
    });
    expect(plan.milestones.some((m) => m.objective === "table-manners")).toBe(false);
  });

  it("lets interests break ties but never outweigh the parent's goals", () => {
    const plan = run({ goals: ["personal-safety"], interests: ["entrepreneurship", "cooking", "sports"] });
    expect(plan.programs[0].program).toBe("safety-and-awareness");
  });
});

describe("plan", () => {
  it("builds 7, 30 and 90-day horizons with a welcome first", () => {
    const plan = run({ goals: ["sharing", "dining-etiquette"], days: "3", minutes: "10" });
    expect(plan.items[0].kind).toBe("welcome");
    const week = plan.items.filter((i) => i.horizon === 7 && i.kind !== "welcome" && i.kind !== "achievement");
    expect(week.length).toBeGreaterThanOrEqual(3);
    expect(week.length).toBeLessThanOrEqual(5);
    expect(plan.items.some((i) => i.horizon === 30)).toBe(true);
    expect(plan.first_challenge?.horizon).toBe(7);
    expect(plan.milestones[0].horizon).toBe(30);
  });

  it("free families get a full plan; the first week only uses content they can open", () => {
    const plan = run({ goals: ["financial-literacy", "sharing"], entitled_premium: false });
    expect(plan.programs.length).toBeGreaterThan(0);
    for (const i of plan.items.filter((x) => x.horizon === 7)) expect(i.can_open).toBe(true);
    const premium = plan.programs.find((p) => p.premium);
    if (premium) expect(premium.can_open).toBe(false);
    expect(plan.first_challenge?.can_open).toBe(true);
  });

  it("never lists the same item twice", () => {
    const plan = run({ goals: ["improve-manners", "responsibility", "frustration"] });
    const keys = plan.items.map((i) => i.key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("writes milestones as practice, not promises of mastery", () => {
    const plan = run({ goals: ["sharing", "gratitude", "responsibility", "confidence"] });
    expect(plan.milestones.length).toBeLessThanOrEqual(3);
    for (const m of plan.milestones) {
      expect(m.title).toMatch(/^Practices /);
      expect(m.title).not.toMatch(/master|guarantee|will /i);
    }
  });

  it("one child's answers never affect a sibling's plan", () => {
    const sibling = run({ nickname: "Leo", goals: ["leadership"], age: 12, division: "intermediate" });
    run({ goals: ["sharing"], skills: { shares: { answer: "learning" } } });
    const again = run({ nickname: "Leo", goals: ["leadership"], age: 12, division: "intermediate" });
    expect(again).toEqual(sibling);
  });

  it("the child's view has no reasons, scores or parent wording", () => {
    const plan = run({ goals: ["sharing", "frustration"] });
    const view = JSON.stringify(childView(plan, defs.goals));
    expect(view).not.toMatch(/reason|score|factors|recommend|because/i);
    expect(view).toContain("Super Sharer");
  });
});

describe("fictional test families", () => {
  const families = [
    { name: "7-year-old animal lover, sharing", c: { age: 7, goals: ["sharing", "gratitude"], interests: ["animals"] } },
    { name: "12-year-old gamer, digital safety", c: { age: 12, division: "intermediate", goals: ["digital-safety", "friendships"], interests: ["video-games"] } },
    { name: "teen preparing for work (Senior not launched)", c: { age: 15, division: "intermediate", goals: ["adulthood", "financial-literacy"] } },
    { name: "AAC user, large buttons, no timers", c: { goals: ["communication", "independence"], comfort: ["no-timers", "larger-buttons", "alternative-communication"] } },
    { name: "free plan family", c: { goals: ["financial-literacy"], entitled_premium: false } },
    { name: "no goals chosen", c: { goals: [] } },
    { name: "artist entrepreneur", c: { age: 11, division: "intermediate", goals: ["entrepreneurship", "confidence"], interests: ["art"] } },
    { name: "sporty, frustration", c: { goals: ["frustration", "leadership"], interests: ["sports"] } },
    { name: "cook, dining and independence", c: { goals: ["dining-etiquette", "independence"], interests: ["cooking"] } },
    { name: "five minute sessions, five days", c: { goals: ["healthy-routines"], days: "5", minutes: "5" } },
    { name: "flexible schedule, every answer prefer not", c: { goals: ["personal-safety"], days: "flexible", skills: { "trusted-adults": { answer: "prefer_not" } } } },
    { name: "has finished much of Charm School", c: { goals: ["improve-manners"], completed: ["book/the-first-class", "book/a-seat-at-the-table"] } },
  ];
  it.each(families)("$name gets a sensible plan", ({ c }) => {
    const plan = run(c as Parameters<typeof child>[0]);
    expect(plan.items[0].kind).toBe("welcome");
    for (const p of plan.programs) expect(p.reason.length).toBeGreaterThan(20);
    for (const i of plan.items) expect(i.reason).toBeTruthy();
    if ((c.goals as string[]).length) expect(plan.programs.length).toBeGreaterThan(0);
  });
});

const EA_SLUGS = Object.fromEntries(["my-everyday-life", "social-stars", "understanding-my-feelings", "focus-and-flourish", "confidence-without-limits", "my-money-journey", "communication-champions", "safe-and-strong", "my-sensory-toolkit", "my-path-to-independence"].map((s) => [s, true]));

describe("Every Ability suggestions", () => {
  it("suggests a matching Every Ability course apart from the plan, never inside it", () => {
    const plan = run({ goals: ["emotional-awareness", "frustration"] });
    expect(plan.every_ability_suggestions.map((p) => p.program)).toContain("understanding-my-feelings");
    expect(plan.programs.some((p) => p.program in EA_SLUGS)).toBe(false);
  });

  it("does not suggest one that matches no goal", () => {
    expect(run({ goals: ["leadership"] }).every_ability_suggestions).toEqual([]);
  });
});

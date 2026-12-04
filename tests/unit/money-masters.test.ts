import { describe, expect, it } from "vitest";
import raw from "../../supabase/content/money-masters.json";
import { contentBody } from "@/lib/content";
import { coins, goalProgress, MAX_JAR, parseSimState, SIM, START, step, type SimState } from "@/lib/money-sim";
import { parseQuiz } from "@/lib/storybook";

type Lesson = { slug: string; body: { type: string; text: string }[]; quiz: { type: string; title: string; prompt: string; config: unknown } };
const content = raw as unknown as { courses: { lessons: Lesson[] }[]; badge: { challenges: string[][] } };

describe("Money Masters sample content", () => {
  const lessons = content.courses.flatMap((c) => c.lessons);

  it("has three courses and ten lessons, all labeled as samples", () => {
    expect(content.courses).toHaveLength(3);
    expect(lessons).toHaveLength(10);
    for (const l of lessons) expect(l.body[0].text.startsWith("SAMPLE LESSON."), l.slug).toBe(true);
  });
  it("covers saving, budgeting and needs versus wants", () => {
    const slugs = lessons.map((l) => l.slug);
    for (const topic of ["saving", "budgeting", "needs-and-wants"]) expect(slugs).toContain(topic);
  });
  it("every lesson body and quiz matches the app's schemas", () => {
    for (const l of lessons) {
      expect(contentBody.safeParse(l.body).success, l.slug).toBe(true);
      expect(parseQuiz({ id: l.slug, title: l.quiz.title, prompt: l.quiz.prompt, type: l.quiz.type, config: l.quiz.config, is_sample: true }), l.slug).not.toBeNull();
    }
  });
  it("has ten challenges, each with instructions and a reflection question", () => {
    expect(content.badge.challenges).toHaveLength(10);
    for (const [title, instructions, prompt] of content.badge.challenges) expect(title && instructions && prompt).toBeTruthy();
  });
  it("never mentions real payment", () => {
    const text = JSON.stringify(content).toLowerCase();
    for (const word of ["credit card", "checkout", "subscribe", "$"]) expect(text).not.toContain(word);
  });
});

describe("Money Lab simulator", () => {
  const run = (actions: Parameters<typeof step>[1][], from: SimState = START) =>
    actions.reduce((s, a) => step(s, a).state, from);
  const job = SIM.jobs[0];

  it("earning puts coins in the pile to sort", () => {
    const r = step(START, { type: "work", job: job.id });
    expect(r.ok).toBe(true);
    expect(r.state.unsorted).toBe(job.coins);
    expect(r.state.earned).toBe(job.coins);
  });
  it("each job can be done once a day", () => {
    const once = run([{ type: "work", job: job.id }]);
    expect(step(once, { type: "work", job: job.id }).ok).toBe(false);
    const tomorrow = step(once, { type: "next_day" }).state;
    expect(tomorrow.day).toBe(2);
    expect(step(tomorrow, { type: "work", job: job.id }).ok).toBe(true);
  });
  it("sorting moves coins into a jar and never makes coins", () => {
    const s = run([{ type: "work", job: job.id }, { type: "sort", jar: "save", coins: 1 }]);
    expect(s.save).toBe(1);
    expect(s.unsorted).toBe(job.coins - 1);
    expect(step(s, { type: "sort", jar: "spend", coins: 99 }).ok).toBe(false);
    expect(step(s, { type: "sort", jar: "spend", coins: 0 }).ok).toBe(false);
  });
  it("buying needs enough in the spend jar and explains need or want", () => {
    const want = SIM.store.find((i) => i.kind === "want")!;
    expect(step(START, { type: "buy", item: want.id }).ok).toBe(false);
    const rich = { ...START, spend: want.price };
    const r = step(rich, { type: "buy", item: want.id });
    expect(r.ok).toBe(true);
    expect(r.state.spend).toBe(0);
    expect(r.state.owned).toEqual([want.id]);
    expect(r.message).toContain("want");
  });
  it("a savings goal is reached only from the save jar", () => {
    const goal = SIM.goals[0];
    const s = step({ ...START, spend: 500 }, { type: "set_goal", goal: goal.id }).state;
    expect(goalProgress(s)?.percent).toBe(0);
    expect(step(s, { type: "buy_goal" }).ok).toBe(false);
    const saved = { ...s, save: goal.price + 1 };
    expect(goalProgress(saved)?.percent).toBe(100);
    const r = step(saved, { type: "buy_goal" });
    expect(r.ok).toBe(true);
    expect(r.state.save).toBe(1);
    expect(r.state.owned).toContain(goal.id);
    expect(r.state.goal).toBeNull();
  });
  it("sharing empties the share jar into the giving total", () => {
    expect(step(START, { type: "give", cause: SIM.causes[0].id }).ok).toBe(false);
    const r = step({ ...START, share: 4 }, { type: "give", cause: SIM.causes[0].id });
    expect(r.state.share).toBe(0);
    expect(r.state.given).toBe(4);
  });
  it("unknown jobs, items, goals and causes are refused", () => {
    expect(step(START, { type: "work", job: "nope" }).ok).toBe(false);
    expect(step({ ...START, spend: 100 }, { type: "buy", item: "nope" }).ok).toBe(false);
    expect(step(START, { type: "set_goal", goal: "nope" }).ok).toBe(false);
    expect(step({ ...START, share: 3 }, { type: "give", cause: "nope" }).ok).toBe(false);
  });
  it("jars stay within the database bounds", () => {
    const full = { ...START, unsorted: MAX_JAR };
    expect(step(full, { type: "work", job: job.id }).ok).toBe(false);
    expect(step({ ...START, unsorted: 1, save: MAX_JAR }, { type: "sort", jar: "save", coins: 1 }).ok).toBe(false);
  });
  it("coins are never lost or invented across a whole week", () => {
    let s = START;
    for (let day = 0; day < 7; day++) {
      for (const j of SIM.jobs) s = step(s, { type: "work", job: j.id }).state;
      while (s.unsorted > 0) s = step(s, { type: "sort", jar: (["spend", "save", "share"] as const)[s.unsorted % 3], coins: 1 }).state;
      s = step(s, { type: "buy", item: SIM.store[0].id }).state;
      s = step(s, { type: "give", cause: SIM.causes[0].id }).state;
      s = step(s, { type: "next_day" }).state;
    }
    const spent = s.owned.reduce((sum, id) => sum + (SIM.store.find((i) => i.id === id)?.price ?? 0), 0);
    expect(s.unsorted + s.spend + s.save + s.share + s.given + spent).toBe(s.earned);
  });
  it("a saved state is read back only if it is valid", () => {
    const good = { ...START, save: 7, owned: ["stickers"], goal: SIM.goals[0].id };
    expect(parseSimState(good)).toEqual(good);
    expect(parseSimState({ ...good, save: -1 })).toEqual(START);
    expect(parseSimState({ ...good, owned: ["<b>"] })).toEqual(START);
    expect(parseSimState({ ...good, goal: "yacht" }).goal).toBeNull();
    expect(parseSimState(null)).toEqual(START);
  });
  it("says coin or coins", () => {
    expect(coins(1)).toBe("1 coin");
    expect(coins(3)).toBe("3 coins");
  });
});

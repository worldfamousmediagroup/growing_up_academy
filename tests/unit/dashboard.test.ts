import { describe, expect, it } from "vitest";
import { countStars, dashboardGoals, journeyBar, pickContinueLesson } from "@/lib/dashboard";
import type { AdventureItem } from "@/lib/journey/adventure";

const L1 = "11111111-1111-4111-8111-111111111111";
const L2 = "22222222-2222-4222-8222-222222222222";
const L3 = "33333333-3333-4333-8333-333333333333";
const item = (id: string, state: AdventureItem["state"] = "planned"): AdventureItem => ({ id, kind: "lesson", title: "t", horizon: 7, sort_order: 0, is_premium: false, href: `/student/lesson/${id}`, state });

describe("stars", () => {
  it("counts finished lessons, finished books and approved challenges once each", () => {
    const stars = countStars(
      [{ lesson_id: L1, status: "completed" }, { lesson_id: L1, status: "completed" }, { lesson_id: L2, status: "started" }],
      [{ storybook_id: "b1", finished: true }, { storybook_id: "b2", finished: false }],
      [{ id: "s1", achievement_id: "a1", status: "approved" }, { id: "s2", achievement_id: "a2", status: "ready_for_review" }],
    );
    expect(stars).toBe(3);
  });
  it("gives nothing for a challenge still waiting for a grown-up", () => {
    expect(countStars([], [], [{ id: "s", achievement_id: "a", status: "ready_for_review" }])).toBe(0);
  });
});

describe("continue learning", () => {
  it("resumes the plan's lesson first", () => {
    expect(pickContinueLesson({ adventure: { resume: { title: "x", href: `/student/lesson/${L2}` } }, items: [item(L1)], progress: [], starterLessonIds: [L3] })).toBe(L2);
  });
  it("skips a finished resume and takes the next unfinished plan lesson", () => {
    expect(pickContinueLesson({ adventure: { resume: { title: "x", href: `/student/lesson/${L1}` } }, items: [item(L1), item(L2)], progress: [{ lesson_id: L1, status: "completed" }], starterLessonIds: [] })).toBe(L2);
  });
  it("with no plan, picks a started lesson, then the first unfinished starter lesson", () => {
    expect(pickContinueLesson({ adventure: null, items: [], progress: [{ lesson_id: L3, status: "started" }], starterLessonIds: [L1] })).toBe(L3);
    expect(pickContinueLesson({ adventure: null, items: [], progress: [{ lesson_id: L1, status: "completed" }], starterLessonIds: [L1, L2] })).toBe(L2);
  });
  it("returns null when everything is finished", () => {
    expect(pickContinueLesson({ adventure: null, items: [], progress: [{ lesson_id: L1, status: "completed" }], starterLessonIds: [L1] })).toBeNull();
  });
});

describe("growth journey bar", () => {
  it("uses the plan's milestone when there is a plan", () => {
    expect(journeyBar({ milestone: { title: "Build good habits" }, planDone: 2, planTotal: 5, starterDone: 9, starterTotal: 9, levels: [] })).toEqual({ label: "Build good habits", done: 2, total: 5, level: null });
  });
  it("falls back to the starter course and shows the latest level", () => {
    const bar = journeyBar({ milestone: null, planDone: 0, planTotal: 0, starterDone: 3, starterTotal: 12, levels: [{ title: "Charm Crew Member" }, { title: "Charm Ambassador" }] });
    expect(bar).toEqual({ label: "Finish my first course", done: 3, total: 12, level: "Charm Ambassador" });
  });
});

describe("dashboard goals", () => {
  it("shows at most three, giving open goals the places first", () => {
    const active = [1, 2, 3, 4].map((n) => ({ id: `a${n}`, title: `A${n}` }));
    expect(dashboardGoals(active, [{ id: "d", title: "D" }]).map((g) => g.id)).toEqual(["a1", "a2", "a3"]);
  });
  it("fills spare places with achieved goals, listed first and checked", () => {
    const goals = dashboardGoals([{ id: "a", title: "A" }], [{ id: "d1", title: "D1" }, { id: "d2", title: "D2" }, { id: "d3", title: "D3" }]);
    expect(goals).toEqual([
      { id: "d1", title: "D1", achieved: true },
      { id: "d2", title: "D2", achieved: true },
      { id: "a", title: "A", achieved: false },
    ]);
  });
});

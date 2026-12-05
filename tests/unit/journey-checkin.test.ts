import { describe, expect, it } from "vitest";
import { buildWeeklyReport, compareGoals, difficultyFor, nextCheckIn, parseWeek, suggestPlanUpdate, weekOf } from "@/lib/journey/checkin";

describe("monthly check-in", () => {
  it("is due 30 days after the plan or the last check-in, whichever is later", () => {
    const now = new Date("2026-03-15T12:00:00Z");
    expect(nextCheckIn(null, null, now)).toBeNull();
    const fromPlan = nextCheckIn("2026-02-01T00:00:00Z", null, now)!;
    expect(fromPlan.isDue).toBe(true);
    const fromCheckIn = nextCheckIn("2026-01-01T00:00:00Z", "2026-03-01T00:00:00Z", now)!;
    expect(fromCheckIn.isDue).toBe(false);
    expect(fromCheckIn.days).toBe(16);
  });

  it("compares old and new goals", () => {
    expect(compareGoals(["manners", "sharing"], ["sharing", "money"])).toEqual({ kept: ["sharing"], added: ["money"], dropped: ["manners"], changed: true });
    expect(compareGoals(["a", "b"], ["a", "b"]).changed).toBe(false);
    expect(compareGoals(["a", "b"], ["b", "a"]).changed).toBe(true);
  });

  it("offers a plan update only for a reason, and explains it", () => {
    expect(suggestPlanUpdate(false, "about_right", { manners: "some" })).toEqual([]);
    expect(suggestPlanUpdate(true, "too_hard", { manners: "reached" })).toHaveLength(3);
  });

  it("moves difficulty one step at most", () => {
    expect(difficultyFor("matched", "too_hard")).toBe("easier");
    expect(difficultyFor("challenging", "too_hard")).toBe("matched");
    expect(difficultyFor("easier", "too_easy")).toBe("matched");
    expect(difficultyFor("matched", "about_right")).toBe("matched");
  });
});

describe("weekly report", () => {
  it("uses Monday-to-Monday weeks and never a future week", () => {
    expect(weekOf(new Date("2026-03-15T23:00:00Z")).start.toISOString()).toBe("2026-03-09T00:00:00.000Z");
    const now = new Date("2026-03-15T12:00:00Z");
    expect(parseWeek("2026-03-04", now).start.toISOString()).toBe("2026-03-02T00:00:00.000Z");
    expect(parseWeek("2027-01-01", now).start.toISOString()).toBe("2026-03-09T00:00:00.000Z");
    expect(parseWeek("nonsense", now).start.toISOString()).toBe("2026-03-09T00:00:00.000Z");
  });

  it("counts only the week's events and stays kind when nothing happened", () => {
    const { start, end } = weekOf(new Date("2026-03-11T00:00:00Z"));
    const report = buildWeeklyReport("Maya", [
      { kind: "lesson", title: "The Magic Words", at: "2026-03-10T10:00:00Z" },
      { kind: "badge", title: "Manners", at: "2026-03-12T10:00:00Z" },
      { kind: "lesson", title: "Old", at: "2026-03-01T10:00:00Z" },
    ], start, end);
    expect(report.totals).toEqual({ lesson: 1, storybook: 0, challenge: 0, badge: 1 });
    expect(report.headline).toMatch(/new badge/);
    expect(buildWeeklyReport("Maya", [], start, end).headline).toMatch(/quiet week/);
  });
});

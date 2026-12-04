import { describe, expect, it } from "vitest";
import { perSession, weekPlan, type ScheduleItem } from "@/lib/journey/schedule";

const item = (n: number, kind = "lesson", horizon = 7, done = false): ScheduleItem => ({ id: String(n), title: `Item ${n}`, kind, horizon, done });

describe("weekPlan", () => {
  it("sizes sessions by minutes", () => {
    expect(perSession(3)).toBe(1);
    expect(perSession(10)).toBe(2);
    expect(perSession(60)).toBe(4);
  });

  it("places unfinished activities on the chosen days, earliest horizon first", () => {
    const items = [item(1, "lesson", 30), item(2), item(3, "storybook"), item(4, "lesson", 7, true), item(5)];
    const { sessions, later } = weekPlan(items, "2", 5);
    expect(sessions.map((s) => s.day)).toEqual(["Tuesday", "Thursday"]);
    expect(sessions.map((s) => s.items.map((i) => i.id))).toEqual([["2"], ["3"]]);
    expect(later).toBe(2);
  });

  it("keeps challenges on their own line and skips finished ones", () => {
    const items = [item(1, "achievement"), item(2, "achievement", 7, true), item(3, "achievement", 30), item(4, "achievement", 30)];
    const { challenges, sessions } = weekPlan(items, "5", 10);
    expect(challenges.map((c) => c.id)).toEqual(["1", "3"]);
    expect(sessions).toHaveLength(5);
    expect(sessions.every((s) => s.items.length === 0)).toBe(true);
  });

  it("falls back to a flexible pattern", () => {
    expect(weekPlan([], "weird", 10).sessions.map((s) => s.day)).toEqual(["Monday", "Wednesday", "Friday"]);
  });
});

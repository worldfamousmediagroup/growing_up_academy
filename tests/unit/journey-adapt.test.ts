import { describe, expect, it } from "vitest";
import { engagedObjectives, stepDifficulty, suggestAdaptations } from "@/lib/journey/adapt";
import type { Item } from "@/lib/journey/engine";

const now = new Date("2026-03-15T12:00:00Z");
const tap = (feeling: "too_easy" | "just_right" | "too_hard", daysAgo: number) => ({ feeling, at: new Date(now.getTime() - daysAgo * 86400000).toISOString() });
const base = { nickname: "Maya", difficulty: "matched" as const, weekOneTotal: 4, weekOneDone: 1, now };

describe("plan adaptation", () => {
  it("suggests easier after two recent 'too hard' taps", () => {
    const s = suggestAdaptations({ ...base, feelings: [tap("too_hard", 1), tap("just_right", 2), tap("too_hard", 3)] });
    expect(s.map((x) => x.kind)).toEqual(["easier"]);
    expect(s[0].reasons[0]).toMatch(/2 of the last 3/);
  });

  it("ignores old taps and one-off taps", () => {
    expect(suggestAdaptations({ ...base, feelings: [tap("too_hard", 1), tap("too_hard", 20)] })).toEqual([]);
  });

  it("suggests more challenge only after three 'too easy' taps and no 'too hard'", () => {
    expect(suggestAdaptations({ ...base, feelings: [tap("too_easy", 1), tap("too_easy", 2), tap("too_easy", 3)] })[0].kind).toBe("harder");
    expect(suggestAdaptations({ ...base, feelings: [tap("too_easy", 1), tap("too_easy", 2), tap("too_easy", 3), tap("too_hard", 4)] })).toEqual([]);
  });

  it("never suggests beyond the easiest or hardest setting", () => {
    expect(suggestAdaptations({ ...base, difficulty: "easier", feelings: [tap("too_hard", 1), tap("too_hard", 2)] })).toEqual([]);
  });

  it("suggests moving on when the first week is done", () => {
    expect(suggestAdaptations({ ...base, feelings: [], weekOneDone: 4 })[0].kind).toBe("next");
  });

  it("steps difficulty one level at a time", () => {
    expect(stepDifficulty("challenging", "easier")).toBe("matched");
    expect(stepDifficulty("easier", "harder")).toBe("matched");
    expect(stepDifficulty("matched", "next")).toBe("matched");
  });

  it("counts engagement by objective, skipping lessons that felt too hard", () => {
    const item = (key: string, objectives: string[]): Item => ({ kind: "lesson", key, title: key, program: "p", objectives, divisions: [], published: true, premium: false, sort: 0 });
    const items = [item("lesson:a", ["manners"]), item("lesson:b", ["manners", "sharing"]), item("lesson:c", ["sharing"])];
    expect(engagedObjectives(items, ["lesson:a", "lesson:b", "lesson:c"], ["c"])).toEqual({ manners: 2, sharing: 1 });
  });
});

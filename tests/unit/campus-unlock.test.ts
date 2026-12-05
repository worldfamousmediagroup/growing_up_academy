import { describe, expect, it } from "vitest";
import { charmProgress, lockLabel, lockMessage, placeState } from "@/lib/campus-unlock";

const course = { title: "First Impressions", lessonIds: ["a", "b", "c"] };
const prog = (slug: string, requires_premium = true, release_state = "available") => ({ slug, requires_premium, release_state });

describe("Charm School first", () => {
  it("counts a course as finished only when every lesson is done", () => {
    expect(charmProgress([course], new Set(["a", "b"]))).toMatchObject({ done: false, finished: 2, total: 3, courses: ["First Impressions"] });
    expect(charmProgress([course], new Set(["a", "b", "c"])).done).toBe(true);
    expect(charmProgress([course, { title: "Table Talk", lessonIds: ["d"] }], new Set(["d"])).done).toBe(true);
  });

  it("does not hold anything back when Charm School has no lessons yet", () => {
    expect(charmProgress([], new Set()).done).toBe(true);
    expect(charmProgress([{ title: "Empty", lessonIds: [] }], new Set()).done).toBe(true);
  });

  it("keeps Charm School, the Welcome Hall, the Library and the Every Ability Center open", () => {
    for (const place of [
      { feature: null, program: prog("charm-school", false) },
      { feature: "welcome", program: null },
      { feature: "library", program: null },
      { feature: "every_ability", program: null },
    ]) {
      expect(placeState(place, false, false)).toEqual({ state: "open", needs: [] });
    }
  });

  it("closes other buildings until a Charm School course is finished", () => {
    expect(placeState({ feature: "trophies", program: null }, true, false)).toEqual({ state: "locked", needs: ["charm"] });
    expect(placeState({ feature: null, program: prog("money-masters") }, true, false)).toEqual({ state: "locked", needs: ["charm"] });
    expect(placeState({ feature: null, program: prog("money-masters") }, true, true)).toEqual({ state: "open", needs: [] });
  });

  it("still applies the Premium plan on top, and says both reasons", () => {
    expect(placeState({ feature: null, program: prog("money-masters") }, false, true)).toEqual({ state: "locked", needs: ["premium"] });
    expect(placeState({ feature: null, program: prog("money-masters") }, false, false)).toEqual({ state: "locked", needs: ["charm", "premium"] });
    expect(placeState({ feature: null, program: prog("money-masters", true, "coming_later") }, false, false).state).toBe("coming_later");
  });

  it("tells the child which course to finish, in friendly words", () => {
    const charm = { courses: ["First Impressions"] };
    expect(lockMessage(["charm"], charm)).toBe("This building opens when you finish the “First Impressions” course in Charm School. You can do it!");
    expect(lockMessage(["premium"], charm)).toBe("This building opens with the Premium plan. Ask your grown-up about it.");
    expect(lockMessage(["charm", "premium"], charm)).toContain("also needs the Premium plan");
    expect(lockMessage(["charm"], { courses: ["A", "B", "C"] }, "lesson")).toBe("This lesson opens when you finish a Charm School course. Try “A”, “B” or “C”!");
    expect(lockLabel(["charm"], charm)).toBe("Finish “First Impressions” first");
    expect(lockLabel(["premium"], charm)).toBe("Ask your grown-up");
  });
});

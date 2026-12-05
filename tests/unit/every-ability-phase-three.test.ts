import { describe, expect, it } from "vitest";
import { DASHBOARD_SECTIONS } from "@/lib/learning-profile";
import { readChildMilestones, stepsLine } from "@/lib/milestones";
import {
  addToMessage, MAX_CELLS, MAX_MESSAGE, messageText, readChildTalkBoards, TALK_PICTURES, TALK_TEMPLATES, talkBoardFromForm, talkBoardInput,
} from "@/lib/talk-boards";

const form = (entries: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) f.append(k, v);
  return f;
};

describe("talk boards", () => {
  it("every starting point is a valid board", () => {
    for (const t of TALK_TEMPLATES) {
      expect(talkBoardInput.safeParse({ title: t.title, cells: t.cells, columns: t.columns, read_aloud: true, template: t.slug }).success, t.slug).toBe(true);
    }
  });

  it("the needs board can ask for a break, help and the bathroom", () => {
    const needs = TALK_TEMPLATES.find((t) => t.slug === "my-needs")!.cells.map((c) => c.label);
    expect(needs).toEqual(expect.arrayContaining(["I need a break", "Help, please", "Bathroom, please"]));
  });

  it("picture labels are unique so cards are never confused", () => {
    const labels = TALK_PICTURES.map((p) => p.label);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it("reads the builder form and rejects a board that is too big or empty", () => {
    const ok = talkBoardFromForm(form({ title: "Mine", cells: JSON.stringify([{ icon: "👍", label: "Yes" }]), columns: "4", read_aloud: "on" }));
    expect(ok.success && ok.data).toMatchObject({ title: "Mine", columns: 4, read_aloud: true, template: null });
    const odd = talkBoardFromForm(form({ title: "Mine", cells: JSON.stringify([{ icon: "👍", label: "Yes" }]), columns: "9" }));
    expect(odd.success && odd.data.columns).toBe(3);
    const big = Array.from({ length: MAX_CELLS + 1 }, (_, i) => ({ icon: "⭐", label: `Cell ${i}` }));
    expect(talkBoardFromForm(form({ title: "Big", cells: JSON.stringify(big) })).success).toBe(false);
    expect(talkBoardFromForm(form({ title: "Empty", cells: "[]" })).success).toBe(false);
    expect(talkBoardFromForm(form({ title: "Bad", cells: "not json" })).success).toBe(false);
  });

  it("skips broken rows from the child device", () => {
    const boards = readChildTalkBoards([
      { id: "a", title: "Good", cells: [{ icon: "👍", label: "Yes" }], columns: 9, read_aloud: false },
      { id: "b", title: "Broken", cells: "nope" },
      { id: "c", title: "Empty", cells: [] },
      null,
    ]);
    expect(boards).toEqual([{ id: "a", title: "Good", cells: [{ icon: "👍", label: "Yes" }], columns: 3, read_aloud: false }]);
    expect(readChildTalkBoards("nope")).toEqual([]);
  });

  it("builds a message of up to a fixed number of pictures and says it plainly", () => {
    let m: { icon: string; label: string }[] = [];
    for (let i = 0; i < MAX_MESSAGE + 3; i++) m = addToMessage(m, { icon: "➕", label: "More" });
    expect(m).toHaveLength(MAX_MESSAGE);
    expect(messageText([{ icon: "💧", label: "Drink, please." }, { icon: "🙏", label: "Thank you" }])).toBe("Drink, please, Thank you");
  });

  it("a grown-up can hide the talk board like any other home section", () => {
    expect(DASHBOARD_SECTIONS).toContain("talk");
  });
});

describe("goal milestones", () => {
  it("reads steps defensively", () => {
    expect(readChildMilestones([{ goal_id: "g", title: "Step", reached: true }, { goal_id: 1, title: "x" }, { goal_id: "g", title: " " }])).toEqual([
      { goal_id: "g", title: "Step", reached: true },
    ]);
    expect(readChildMilestones(null)).toEqual([]);
  });

  it("uses encouraging words, never late or failed", () => {
    const lines = [stepsLine([{ reached: false }]), stepsLine([{ reached: true }, { reached: false }]), stepsLine([{ reached: true }])];
    expect(lines).toEqual(["1 small step to try, one at a time.", "1 of 2 small steps reached. Keep going at your own pace.", "Every step reached! Well done."]);
    for (const l of lines) expect(l.toLowerCase()).not.toMatch(/late|fail|behind|should/);
  });
});

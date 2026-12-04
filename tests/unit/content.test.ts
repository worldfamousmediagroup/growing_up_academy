import { describe, expect, it } from "vitest";
import { canTransition, contentBody, parseEditorText, toEditorText } from "@/lib/content";
import { readAvatar, DEFAULT_AVATAR, avatarSchema, switchLook, HAIR_BY_LOOK, ACCESSORY_BY_LOOK } from "@/lib/avatars";
import { stripeMode } from "@/lib/env";

describe("lesson editor text", () => {
  it("parses paragraphs, tips and questions", () => {
    const blocks = parseEditorText("Hello there.\n\nTip: Smile.\n\nAsk: What would you say?");
    expect(blocks).toEqual([
      { type: "paragraph", text: "Hello there." },
      { type: "tip", text: "Smile." },
      { type: "question", text: "What would you say?" },
    ]);
    expect(contentBody.safeParse(blocks).success).toBe(true);
    expect(parseEditorText(toEditorText(blocks))).toEqual(blocks);
  });
});

describe("content workflow", () => {
  it("lets editors submit but not publish", () => {
    expect(canTransition("draft", "in_review", false)).toBe(true);
    expect(canTransition("draft", "published", false)).toBe(false);
    expect(canTransition("in_review", "published", false)).toBe(false);
  });
  it("lets reviewers publish and schedule", () => {
    expect(canTransition("in_review", "published", true)).toBe(true);
    expect(canTransition("draft", "scheduled", true)).toBe(true);
    expect(canTransition("published", "published", true)).toBe(false);
  });
});

describe("avatars", () => {
  it("falls back to defaults for bad stored values", () => {
    expect(readAvatar({ skin: "#000000", hair: "long" })).toEqual({ ...DEFAULT_AVATAR, hair: "long" });
    expect(readAvatar(null)).toEqual(DEFAULT_AVATAR);
  });
  it("offers boy styles like fades, waves and locs, and girl styles like ponytails and puffs", () => {
    for (const h of ["short", "fade", "waves", "locs", "cornrows", "buzz"]) expect(HAIR_BY_LOOK.boy).toContain(h);
    for (const h of ["long", "ponytail", "puffs", "braids", "bun"]) expect(HAIR_BY_LOOK.girl).toContain(h);
    expect(HAIR_BY_LOOK.boy).not.toContain("ponytail");
    expect(ACCESSORY_BY_LOOK.boy).not.toContain("bow");
  });
  it("refuses a hair style or accessory from the other look", () => {
    const boy = { ...DEFAULT_AVATAR, look: "boy" as const, hair: "fade" };
    expect(avatarSchema.safeParse(boy).success).toBe(true);
    expect(avatarSchema.safeParse({ ...boy, hair: "ponytail" }).success).toBe(false);
    expect(avatarSchema.safeParse({ ...boy, accessory: "bow" }).success).toBe(false);
  });
  it("switching looks swaps in a style that fits", () => {
    const girl = { ...DEFAULT_AVATAR, hair: "ponytail", accessory: "bow" };
    expect(switchLook(girl, "boy")).toMatchObject({ look: "boy", hair: "short", accessory: "none" });
    expect(switchLook({ ...DEFAULT_AVATAR, hair: "curly", accessory: "glasses" }, "boy")).toMatchObject({ hair: "curly", accessory: "glasses" });
  });
  it("gives avatars saved before looks existed the look that fits their hair", () => {
    expect(readAvatar({ hair: "short" }).look).toBe("boy");
    expect(readAvatar({ hair: "puffs" }).look).toBe("girl");
    expect(readAvatar({ hair: "curly", accessory: "bow" }).look).toBe("girl");
  });
});

describe("stripe mode", () => {
  it("recognizes test and live keys", () => {
    expect(stripeMode("")).toBe("unconfigured");
    expect(stripeMode("sk_test_123")).toBe("test");
    expect(stripeMode("sk_live_123")).toBe("live");
  });
});

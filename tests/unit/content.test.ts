import { describe, expect, it } from "vitest";
import { canTransition, contentBody, parseEditorText, toEditorText } from "@/lib/content";
import { readAvatar, DEFAULT_AVATAR } from "@/lib/avatars";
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
});

describe("stripe mode", () => {
  it("recognizes test and live keys", () => {
    expect(stripeMode("")).toBe("unconfigured");
    expect(stripeMode("sk_test_123")).toBe("test");
    expect(stripeMode("sk_live_123")).toBe("live");
  });
});

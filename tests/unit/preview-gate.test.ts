import { afterEach, describe, expect, it } from "vitest";
import { isPreviewExempt, previewPassword, previewToken, safeNext, sameText } from "@/lib/preview-gate";

describe("private preview gate", () => {
  afterEach(() => {
    delete process.env.PREVIEW_PASSWORD;
  });

  it("is off unless a password is set", () => {
    expect(previewPassword()).toBe("");
    process.env.PREVIEW_PASSWORD = "  sunflower  ";
    expect(previewPassword()).toBe("sunflower");
  });

  it("signs the password instead of storing it", async () => {
    const a = await previewToken("sunflower", "secret-one");
    expect(a).toMatch(/^[0-9a-f]{64}$/);
    expect(a).not.toContain("sunflower");
    expect(await previewToken("sunflower", "secret-one")).toBe(a);
    expect(await previewToken("sunflower", "secret-two")).not.toBe(a);
    expect(await previewToken("sunflowers", "secret-one")).not.toBe(a);
  });

  it("compares tokens exactly", () => {
    expect(sameText("abc", "abc")).toBe(true);
    expect(sameText("abc", "abd")).toBe(false);
    expect(sameText("abc", "abcd")).toBe(false);
  });

  it("lets only the password page and the Stripe webhook through", () => {
    expect(isPreviewExempt("/preview-access")).toBe(true);
    expect(isPreviewExempt("/api/preview-access")).toBe(true);
    expect(isPreviewExempt("/api/stripe/webhook")).toBe(true);
    expect(isPreviewExempt("/")).toBe(false);
    expect(isPreviewExempt("/student")).toBe(false);
    expect(isPreviewExempt("/preview-accessible")).toBe(false);
  });

  it("only returns to pages on this site", () => {
    expect(safeNext("/student/place/money-lab?x=1")).toBe("/student/place/money-lab?x=1");
    expect(safeNext("//evil.example")).toBe("/");
    expect(safeNext("/\\evil.example")).toBe("/");
    expect(safeNext("https://evil.example")).toBe("/");
    expect(safeNext(null)).toBe("/");
  });
});

import { describe, expect, it } from "vitest";
import { LIMITS, limitKey } from "@/lib/rate-limit";

describe("rate limit keys", () => {
  it("are stable and ignore case and spacing in the subject", () => {
    expect(limitKey("signInEmail", " Parent@Example.test ")).toBe(limitKey("signInEmail", "parent@example.test"));
  });
  it("differ between limits for the same subject", () => {
    expect(limitKey("signInEmail", "a@b.test")).not.toBe(limitKey("resetEmail", "a@b.test"));
  });
  it("never contain the email or address itself", () => {
    expect(limitKey("signInEmail", "parent@example.test")).not.toContain("parent");
    expect(limitKey("contactIp", "203.0.113.9")).toMatch(/^[0-9a-f]{64}$/);
  });
  it("keep every limit positive", () => {
    for (const { max, windowSeconds } of Object.values(LIMITS)) {
      expect(max).toBeGreaterThan(0);
      expect(windowSeconds).toBeGreaterThan(0);
    }
  });
});

import { describe, expect, it } from "vitest";
import { KID_PICTURES, kidCode, normalizeFamilyCode } from "@/lib/kid-pictures";

describe("kid sign-in codes", () => {
  it("has 12 different pictures", () => {
    expect(new Set(KID_PICTURES.map((p) => p.id)).size).toBe(12);
  });
  it("accepts exactly 4 known pictures, in order", () => {
    expect(kidCode(["star", "apple", "rocket", "cat"])).toBe("star-apple-rocket-cat");
    expect(kidCode(["star", "star", "star", "star"])).toBe("star-star-star-star");
    expect(kidCode(["star", "apple", "rocket"])).toBeNull();
    expect(kidCode(["star", "apple", "rocket", "unicorn"])).toBeNull();
  });
  it("tidies family codes", () => {
    expect(normalizeFamilyCode(" sunny-4821 ")).toBe("SUNNY-4821");
    expect(normalizeFamilyCode("sunny4821")).toBe("SUNNY-4821");
    expect(normalizeFamilyCode("SUN-48")).toBeNull();
  });
});

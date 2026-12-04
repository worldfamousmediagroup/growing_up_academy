import { describe, expect, it } from "vitest";
import { validateNickname } from "@/lib/nickname";

describe("validateNickname", () => {
  it.each(["Ava", "Mia Rose", "Jo", "Michelle", "Kid2"])("accepts %s", (name) => {
    expect(validateNickname(name).ok).toBe(true);
  });
  it("trims and collapses spaces", () => {
    expect(validateNickname("  Mia   Rose ")).toEqual({ ok: true, value: "Mia Rose" });
  });
  it.each([
    ["A", "at least 2"],
    ["x@evil", "Start with a letter"],
    ["Ava 5551234", "long numbers"],
    ["Ava Marie Smith", "full name"],
    ["Stupid Sam", "kind"],
    ["Averyveryverylongname1", "20 characters"],
  ])("rejects %s", (name, reason) => {
    const result = validateNickname(name);
    expect(result.ok).toBe(false);
    if (!result.ok && reason) expect(result.reason.toLowerCase()).toContain(reason.toLowerCase());
  });
});

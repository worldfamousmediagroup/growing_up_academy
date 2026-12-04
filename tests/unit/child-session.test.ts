import { describe, expect, it } from "vitest";
import { CHILD_SESSION_HOURS, decodeChildSession, encodeChildSession, isAdultOnlyPath } from "@/lib/child-session";

const secret = "a".repeat(40);
const session = { token: "ab".repeat(32), issuedAt: 1_000_000 };

describe("child session cookie", () => {
  it("round-trips a signed session", () => {
    expect(decodeChildSession(encodeChildSession(session, secret), secret, 1_000_000)).toEqual(session);
  });
  it("rejects a tampered payload", () => {
    const [, sig] = encodeChildSession(session, secret).split(".");
    const forged = Buffer.from(JSON.stringify({ ...session, token: "cd".repeat(32) })).toString("base64url");
    expect(decodeChildSession(`${forged}.${sig}`, secret, 1_000_000)).toBeNull();
  });
  it("rejects a different secret", () => {
    expect(decodeChildSession(encodeChildSession(session, secret), "b".repeat(40), 1_000_000)).toBeNull();
  });
  it("expires", () => {
    const value = encodeChildSession(session, secret);
    expect(decodeChildSession(value, secret, 1_000_000 + CHILD_SESSION_HOURS * 3600_000 + 1)).toBeNull();
  });
  it("refuses a short secret", () => {
    expect(() => encodeChildSession(session, "short")).toThrow();
  });
  it("refuses a token that is not 32 random bytes in hex", () => {
    expect(() => encodeChildSession({ token: "not-a-token", issuedAt: 1 }, secret)).toThrow();
  });
  it.each(["/parent", "/parent/billing", "/admin", "/admin/plans", "/api/billing/checkout", "/api/account/export"])("blocks %s in child mode", (p) => {
    expect(isAdultOnlyPath(p)).toBe(true);
  });
  it.each(["/student", "/student/lesson/x", "/parents", "/books", "/administrator-guide"])("allows %s", (p) => {
    expect(isAdultOnlyPath(p)).toBe(false);
  });
});

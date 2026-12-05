import { NextRequest } from "next/server";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CHILD_COOKIE, encodeChildSession } from "@/lib/child-session";

const secret = "s".repeat(40);
const childCookie = () => encodeChildSession({ token: "ab".repeat(32), issuedAt: Date.now() }, secret);

function request(path: string, method = "GET") {
  const req = new NextRequest(`http://localhost${path}`, { method });
  req.cookies.set(CHILD_COOKIE, childCookie());
  req.cookies.set("sb-127-auth-token", "left-behind");
  req.cookies.set("sb-127-auth-token-code-verifier", "left-behind");
  return req;
}

/** Set-Cookie headers that expire a cookie (delete it). */
const deleted = (res: Response) =>
  res.headers.getSetCookie().filter((c) => /Expires=Thu, 01 Jan 1970|Max-Age=0/i.test(c)).map((c) => c.split("=")[0]);

let proxy: typeof import("@/proxy").proxy;

describe("proxy in child mode", () => {
  beforeAll(async () => {
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??= "test-publishable-key";
    ({ proxy } = await import("@/proxy"));
  });
  beforeEach(() => {
    process.env.CHILD_MODE_SECRET = secret;
  });
  afterEach(() => {
    delete process.env.CHILD_MODE_SECRET;
  });

  it("clears grown-up sign-in cookies on child page loads", async () => {
    const res = await proxy(request("/student"));
    expect(deleted(res).sort()).toEqual(["sb-127-auth-token", "sb-127-auth-token-code-verifier"]);
    expect(deleted(res)).not.toContain(CHILD_COOKIE);
  });

  it("leaves server actions alone so the grown-up exit can sign a parent in", async () => {
    const res = await proxy(request("/student/grown-up", "POST"));
    expect(deleted(res)).not.toContain("sb-127-auth-token");
  });

  it("still sends child mode away from the parent area", async () => {
    const res = await proxy(request("/parent"));
    expect(res.headers.get("location")).toMatch(/\/student\/grown-up$/);
  });
});

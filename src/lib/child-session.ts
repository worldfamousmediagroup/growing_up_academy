import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Child mode. A parent signs in, then hands the device to a child by opening
 * that child's profile. Opening it signs the parent out on this device and
 * leaves only a child session: a random token, stored hashed in the database,
 * that can do what a child may do and nothing else (see the
 * child_device_sessions migration). Leaving child mode requires the password
 * of the parent who opened it. Children never get credentials.
 *
 * The cookie carries the token plus an HMAC signature, so the proxy can tell a
 * genuine child cookie from a made-up one without a database call. The
 * database decides whether the session is still open.
 */
export const CHILD_COOKIE = "gua_child";
export const CHILD_SESSION_HOURS = 12;

export type ChildSession = { token: string; issuedAt: number };

const TOKEN = /^[0-9a-f]{64}$/;

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function encodeChildSession(session: ChildSession, secret: string): string {
  if (!secret || secret.length < 32) throw new Error("CHILD_MODE_SECRET must be at least 32 characters");
  if (!TOKEN.test(session.token)) throw new Error("Child session token has the wrong shape");
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  return `${payload}.${sign(payload, secret)}`;
}

export function decodeChildSession(value: string | undefined, secret: string, now = Date.now()): ChildSession | null {
  if (!value || !secret) return null;
  const [payload, signature] = value.split(".");
  if (!payload || !signature) return null;
  const expected = Buffer.from(sign(payload, secret));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString()) as ChildSession;
    if (typeof parsed.token !== "string" || !TOKEN.test(parsed.token)) return null;
    if (typeof parsed.issuedAt !== "number" || now - parsed.issuedAt > CHILD_SESSION_HOURS * 3600_000) return null;
    return parsed;
  } catch {
    return null;
  }
}

/** Paths a child session may never open. Checked in the proxy and again on the server. */
export function isAdultOnlyPath(pathname: string): boolean {
  return ["/parent", "/admin", "/api/billing", "/api/account"].some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

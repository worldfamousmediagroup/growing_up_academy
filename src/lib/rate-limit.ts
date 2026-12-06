import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createServiceClient } from "@/lib/supabase/server";

/**
 * Limits for actions people can repeat without signing in. Counted per window
 * in the database, so they hold across server instances. Keys are hashed, so
 * no IP address or email is stored. Supabase Auth also applies its own limits.
 */
export const LIMITS = {
  signInIp: { max: 20, windowSeconds: 15 * 60 },
  signInEmail: { max: 8, windowSeconds: 15 * 60 },
  signUpIp: { max: 10, windowSeconds: 60 * 60 },
  resetIp: { max: 5, windowSeconds: 60 * 60 },
  resetEmail: { max: 3, windowSeconds: 60 * 60 },
  contactIp: { max: 5, windowSeconds: 60 * 60 },
  childExitDevice: { max: 5, windowSeconds: 15 * 60 },
  previewAccessIp: { max: 10, windowSeconds: 15 * 60 },
  inviteUser: { max: 20, windowSeconds: 60 * 60 },
  kidFamilyIp: { max: 20, windowSeconds: 60 * 60 },
  kidSignInIp: { max: 30, windowSeconds: 15 * 60 },
} as const;

export type LimitName = keyof typeof LIMITS;

export const RATE_LIMITED_MESSAGE = "Too many tries. Please wait a few minutes and try again.";

export function limitKey(name: LimitName, subject: string): string {
  return createHash("sha256").update(`${name}:${subject.trim().toLowerCase()}`).digest("hex");
}

/** The client's address as the hosting platform reports it. */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

/**
 * Counts one attempt and says whether it is allowed. If the limiter itself is
 * unavailable the attempt is allowed, so an outage cannot lock families out.
 */
export async function takeLimit(name: LimitName, subject: string): Promise<boolean> {
  const { max, windowSeconds } = LIMITS[name];
  try {
    const { data, error } = await createServiceClient().rpc("rate_limit_take", {
      bucket: limitKey(name, subject),
      max_hits: max,
      window_seconds: windowSeconds,
    });
    if (error) {
      console.error("rate limit check failed", error.message);
      return true;
    }
    return data === true;
  } catch (e) {
    console.error("rate limit check failed", e instanceof Error ? e.message : e);
    return true;
  }
}

/** True when every named limit allows the attempt. Each limit counts the attempt. */
export async function allow(...checks: [LimitName, string][]): Promise<boolean> {
  const results = await Promise.all(checks.map(([name, subject]) => takeLimit(name, subject)));
  return results.every(Boolean);
}

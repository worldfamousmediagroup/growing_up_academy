import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

/** Reads .env.local for the local Supabase keys (tests run only against the local stack). */
export function localEnv(): Record<string, string> {
  const env: Record<string, string> = {};
  try {
    for (const line of readFileSync(".env.local", "utf8").split("\n")) {
      const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
      if (m) env[m[1]] = m[2];
    }
  } catch {}
  return { ...env, ...(process.env as Record<string, string>) };
}

export function serviceClient() {
  const env = localEnv();
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321", env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
}

/** RFC 6238 time-based one-time code, as an authenticator app would show. */
export function totp(secretBase32: string, now = Date.now()) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const c of secretBase32.replace(/=+$/, "").toUpperCase()) bits += alphabet.indexOf(c).toString(2).padStart(5, "0");
  const key = Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(now / 30000)));
  const hmac = createHmac("sha1", key).update(counter).digest();
  const offset = hmac[hmac.length - 1] & 0xf;
  const code = (hmac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000;
  return code.toString().padStart(6, "0");
}

/** Signs up a parent, gives consent and adds one child. Leaves the parent on the dashboard. */
export async function familyWithChild(page: Page, nickname: string) {
  // Each test family signs up from its own (test) address, so the suite's many
  // sign-ups don't trip the per-address sign-up limit, which has its own test.
  await page.setExtraHTTPHeaders({ "x-real-ip": `10.0.${Math.floor(Math.random() * 250)}.${Math.floor(Math.random() * 250)}` });
  const email = `reader.${Date.now()}@example.test`;
  const password = "correct-horse-battery";
  await page.goto("/get-started");
  await page.getByLabel("Your name").fill("Reading Parent");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create parent account" }).click();
  await expect(page).toHaveURL(/\/parent\/consent/);
  await page.getByRole("checkbox", { name: /parent or legal guardian/ }).check();
  await page.getByRole("checkbox", { name: /I have read the notice/ }).check();
  await page.getByLabel("Type your full name to sign").fill("Reading Parent");
  await page.getByRole("button", { name: "Give consent and continue" }).click();
  await expect(page).toHaveURL(/\/parent\/children\/new/);
  await page.getByLabel("First name or nickname").fill(nickname);
  await page.getByLabel("Birth year").selectOption(String(new Date().getUTCFullYear() - 8));
  await page.getByRole("button", { name: "Add child" }).click();
  // A new child goes straight to the My Growth Journey welcome, which can be done later.
  await expect(page).toHaveURL(/\/parent\/journey\//);
  await page.getByRole("link", { name: "Complete This Later" }).click();
  await expect(page).toHaveURL(/\/parent\?added=/);
  return { email, password };
}

/**
 * Marks every lesson of Charm School's first course finished for this child,
 * so the other campus buildings open ("Finish Charm School first").
 */
export async function finishCharmSchool(nickname: string) {
  const db = serviceClient();
  const { data: child } = await db.from("child_profiles").select("id, household_id").eq("nickname", nickname).single();
  const { data: course } = await db.from("courses").select("lessons(id), programs!inner(slug)").eq("programs.slug", "charm-school").order("sort_order").limit(1).single();
  const rows = ((course?.lessons ?? []) as { id: string }[]).map((l) => ({
    child_id: child!.id, lesson_id: l.id, household_id: child!.household_id, status: "completed", completed_at: new Date().toISOString(),
  }));
  expect(rows.length).toBeGreaterThan(0);
  expect((await db.from("lesson_progress").upsert(rows)).error).toBeNull();
}

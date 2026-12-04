import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type Stripe from "stripe";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { applyStripeEvent, getStripe } from "@/lib/billing";

/** Integration test against the local Supabase stack. Skipped when it is not running. */
const env: Record<string, string> = {};
try {
  for (const line of readFileSync(".env.local", "utf8").split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) env[m[1]] = m[2];
  }
} catch {}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const key = process.env.SUPABASE_SECRET_KEY ?? env.SUPABASE_SECRET_KEY;
const reachable = key ? await fetch(`${url}/auth/v1/health`).then((r) => r.ok).catch(() => false) : false;

describe.skipIf(!reachable)("Stripe webhook handling", () => {
  const db = createClient(url, key!, { auth: { persistSession: false } });
  let householdId = "";
  let userId = "";

  beforeAll(async () => {
    const { data } = await db.auth.admin.createUser({ email: `billing.${Date.now()}@example.test`, password: "correct-horse-battery", email_confirm: true });
    userId = data.user!.id;
    const { data: h } = await db.from("households").select("id").eq("created_by", userId).single();
    householdId = h!.id;
  });
  afterAll(async () => {
    if (userId) await db.auth.admin.deleteUser(userId);
  });

  const sub = (status: string) =>
    ({ id: `sub_test_${householdId}`, status, metadata: { household_id: householdId, plan_slug: "family" }, cancel_at_period_end: false, items: { data: [{ current_period_end: 1_900_000_000, price: { id: "price_x" } }] } }) as unknown as Stripe.Subscription;
  const event = (id: string, type: string, object: unknown) => ({ id, type, data: { object } }) as unknown as Stripe.Event;

  it("activates a subscription once, even if Stripe delivers the event twice", async () => {
    const id = `evt_${Date.now()}`;
    expect(await applyStripeEvent(db, event(id, "customer.subscription.created", sub("active")), async () => sub("active"))).toBe("applied");
    expect(await applyStripeEvent(db, event(id, "customer.subscription.created", sub("active")), async () => sub("active"))).toBe("duplicate");
    const { data: plan } = await db.rpc("household_plan", { target: householdId });
    const { data: family } = await db.from("plans").select("id").eq("slug", "family").single();
    expect(plan).toBe(family!.id);
  });

  it("falls back to the free plan when the subscription is canceled", async () => {
    await applyStripeEvent(db, event(`evt_c_${Date.now()}`, "customer.subscription.deleted", sub("canceled")), async () => sub("canceled"));
    const { data: plan } = await db.rpc("household_plan", { target: householdId });
    const { data: free } = await db.from("plans").select("id").eq("slug", "free").single();
    expect(plan).toBe(free!.id);
  });

  it("ignores event types it does not handle", async () => {
    expect(await applyStripeEvent(db, event("evt_other", "charge.refunded", {}), async () => sub("active"))).toBe("ignored");
  });

  it("removes the event record when applying fails, so a retry can succeed", async () => {
    const id = `evt_fail_${Date.now()}`;
    const bad = { ...sub("active"), metadata: {} } as unknown as Stripe.Subscription;
    await expect(applyStripeEvent(db, event(id, "customer.subscription.updated", bad), async () => bad)).rejects.toThrow();
    const { data } = await db.from("stripe_events").select("id").eq("id", id);
    expect(data).toEqual([]);
  });
});

describe("live billing guard", () => {
  it("refuses live keys unless live billing is authorized", () => {
    const before = process.env.STRIPE_SECRET_KEY;
    process.env.STRIPE_SECRET_KEY = "sk_live_example";
    delete process.env.ALLOW_LIVE_BILLING;
    expect(() => getStripe()).toThrow(/blocked/);
    process.env.STRIPE_SECRET_KEY = before ?? "";
  });
});

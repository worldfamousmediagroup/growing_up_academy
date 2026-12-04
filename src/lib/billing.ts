import "server-only";
import Stripe from "stripe";
import type { SupabaseClient } from "@supabase/supabase-js";
import { serverEnv, stripeMode } from "@/lib/env";

/**
 * Stripe client. Test-mode keys only: a live key is refused unless live billing
 * has been explicitly authorized (ALLOW_LIVE_BILLING=yes), which Jay has not done.
 */
export function getStripe(): Stripe | null {
  const { stripeSecretKey } = serverEnv();
  const mode = stripeMode(stripeSecretKey);
  if (mode === "unconfigured") return null;
  if (mode === "live" && process.env.ALLOW_LIVE_BILLING !== "yes") {
    throw new Error("Live Stripe keys are blocked until live billing is authorized.");
  }
  return new Stripe(stripeSecretKey);
}

type Db = SupabaseClient;

const ACTIVE = new Set(["active", "trialing", "past_due"]);

async function planIdFor(db: Db, sub: Stripe.Subscription): Promise<string | null> {
  const slug = sub.metadata?.plan_slug;
  if (slug) {
    const { data } = await db.from("plans").select("id").eq("slug", slug).maybeSingle();
    if (data) return data.id;
  }
  const priceId = sub.items?.data?.[0]?.price?.id;
  if (priceId) {
    const { data } = await db.from("plan_prices").select("plan_id").eq("stripe_price_id", priceId).maybeSingle();
    if (data) return data.plan_id;
  }
  return null;
}

function periodEnd(sub: Stripe.Subscription): string | null {
  const item = sub.items?.data?.[0] as (Stripe.SubscriptionItem & { current_period_end?: number }) | undefined;
  const seconds = item?.current_period_end ?? (sub as unknown as { current_period_end?: number }).current_period_end;
  return seconds ? new Date(seconds * 1000).toISOString() : null;
}

/** Writes one subscription's current state. Safe to call any number of times. */
export async function syncSubscription(db: Db, sub: Stripe.Subscription, householdId?: string) {
  const household = householdId ?? sub.metadata?.household_id;
  if (!household) throw new Error(`subscription ${sub.id} has no household_id metadata`);
  const planId = await planIdFor(db, sub);
  if (!planId) throw new Error(`subscription ${sub.id} matches no plan`);
  const row = {
    household_id: household,
    plan_id: planId,
    stripe_subscription_id: sub.id,
    status: sub.status,
    current_period_end: periodEnd(sub),
    cancel_at_period_end: sub.cancel_at_period_end ?? false,
  };
  const { error } = await db.from("subscriptions").upsert(row, { onConflict: "stripe_subscription_id" });
  if (error) throw error;
  return { active: ACTIVE.has(sub.status), planId };
}

export type ApplyResult = "applied" | "duplicate" | "ignored";

/**
 * Applies a verified Stripe event exactly once. The event id is recorded
 * first; a repeated delivery (Stripe retries) is detected and skipped.
 * If applying fails, the record is removed so Stripe's retry can succeed.
 */
export async function applyStripeEvent(
  db: Db,
  event: Stripe.Event,
  fetchSubscription: (id: string) => Promise<Stripe.Subscription>,
): Promise<ApplyResult> {
  const handled = [
    "checkout.session.completed",
    "customer.subscription.created",
    "customer.subscription.updated",
    "customer.subscription.deleted",
    "invoice.payment_failed",
  ];
  if (!handled.includes(event.type)) return "ignored";

  const { error: insertError } = await db.from("stripe_events").insert({ id: event.id, type: event.type });
  if (insertError) {
    if (insertError.code === "23505") return "duplicate";
    throw insertError;
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.mode !== "subscription" || !session.subscription) break;
        const subId = typeof session.subscription === "string" ? session.subscription : session.subscription.id;
        const sub = await fetchSubscription(subId);
        await syncSubscription(db, sub, session.metadata?.household_id ?? undefined);
        if (session.customer && session.metadata?.household_id) {
          const customer = typeof session.customer === "string" ? session.customer : session.customer.id;
          await db.from("households").update({ stripe_customer_id: customer }).eq("id", session.metadata.household_id);
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        await syncSubscription(db, event.data.object as Stripe.Subscription);
        break;
      }
      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice & { subscription?: string | { id: string } | null };
        const raw = invoice.parent?.subscription_details?.subscription ?? invoice.subscription;
        const subId = typeof raw === "string" ? raw : raw?.id;
        if (subId) await syncSubscription(db, await fetchSubscription(subId));
        break;
      }
    }
    return "applied";
  } catch (error) {
    await db.from("stripe_events").delete().eq("id", event.id);
    throw error;
  }
}

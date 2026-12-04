import { NextResponse, type NextRequest } from "next/server";
import { applyStripeEvent, getStripe } from "@/lib/billing";
import { serverEnv } from "@/lib/env";
import { createServiceClient } from "@/lib/supabase/server";

/** Stripe webhook. The signature is verified before anything is read or written. */
export async function POST(request: NextRequest) {
  const stripe = getStripe();
  const secret = serverEnv().stripeWebhookSecret;
  if (!stripe || !secret) return NextResponse.json({ error: "billing not configured" }, { status: 503 });
  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "missing signature" }, { status: 400 });

  let event;
  try {
    event = stripe.webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return NextResponse.json({ error: "invalid signature" }, { status: 400 });
  }

  try {
    const result = await applyStripeEvent(createServiceClient(), event, (id) => stripe.subscriptions.retrieve(id));
    return NextResponse.json({ received: true, result });
  } catch (error) {
    console.error("stripe webhook failed", event.id, error);
    return NextResponse.json({ error: "processing failed" }, { status: 500 });
  }
}

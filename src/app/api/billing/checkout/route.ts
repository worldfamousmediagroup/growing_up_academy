import { NextResponse, type NextRequest } from "next/server";
import { getAdult } from "@/lib/auth";
import { getStripe } from "@/lib/billing";
import { publicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

/** Starts a Stripe Checkout session (test mode only) for a parent. Never reachable in child mode. */
export async function POST(request: NextRequest) {
  const adult = await getAdult();
  if (!adult) return NextResponse.redirect(new URL("/sign-in", request.url), 303);
  if (adult.householdRole !== "owner") return NextResponse.redirect(new URL("/parent/billing?error=owner", request.url), 303);
  const stripe = getStripe();
  if (!stripe) return NextResponse.redirect(new URL("/parent/billing?error=unconfigured", request.url), 303);

  const form = await request.formData();
  const supabase = await createClient();
  const { data: price } = await supabase
    .from("plan_prices")
    .select("id, interval, amount_cents, currency, stripe_price_id, plan:plans(id, slug, name, is_active, is_free)")
    .eq("id", String(form.get("priceId")))
    .eq("is_active", true)
    .maybeSingle();
  const plan = price?.plan as unknown as { slug: string; name: string; is_active: boolean; is_free: boolean } | undefined;
  if (!price || !plan || !plan.is_active || plan.is_free || price.interval === "once") {
    return NextResponse.redirect(new URL("/parent/billing?error=plan", request.url), 303);
  }
  const { data: household } = await supabase.from("households").select("stripe_customer_id").eq("id", adult.householdId).single();

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: household?.stripe_customer_id ?? undefined,
    customer_email: household?.stripe_customer_id ? undefined : adult.email,
    line_items: [
      price.stripe_price_id
        ? { price: price.stripe_price_id, quantity: 1 }
        : {
            quantity: 1,
            price_data: {
              currency: price.currency,
              unit_amount: price.amount_cents,
              recurring: { interval: price.interval as "month" | "year" },
              product_data: { name: `Growing Up Academy ${plan.name}` },
            },
          },
    ],
    metadata: { household_id: adult.householdId, plan_slug: plan.slug },
    subscription_data: { metadata: { household_id: adult.householdId, plan_slug: plan.slug } },
    success_url: `${publicEnv.siteUrl}/parent/billing?checkout=success`,
    cancel_url: `${publicEnv.siteUrl}/parent/billing?checkout=canceled`,
  });
  return NextResponse.redirect(session.url!, 303);
}

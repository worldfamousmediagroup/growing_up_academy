import { NextResponse, type NextRequest } from "next/server";
import { getAdult } from "@/lib/auth";
import { getStripe } from "@/lib/billing";
import { publicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

/** Opens the Stripe customer portal, where a parent can change or cancel a membership. */
export async function POST(request: NextRequest) {
  const adult = await getAdult();
  if (!adult) return NextResponse.redirect(new URL("/sign-in", request.url), 303);
  const stripe = getStripe();
  if (!stripe) return NextResponse.redirect(new URL("/parent/billing?error=unconfigured", request.url), 303);
  const supabase = await createClient();
  const { data: household } = await supabase.from("households").select("stripe_customer_id").eq("id", adult.householdId).single();
  if (!household?.stripe_customer_id) return NextResponse.redirect(new URL("/parent/billing", request.url), 303);
  const portal = await stripe.billingPortal.sessions.create({
    customer: household.stripe_customer_id,
    return_url: `${publicEnv.siteUrl}/parent/billing`,
  });
  return NextResponse.redirect(portal.url, 303);
}

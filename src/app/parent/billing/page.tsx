import { Button, Card, Container, Notice } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { formatPrice } from "@/lib/catalog";
import { serverEnv, stripeMode } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Membership" };

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ checkout?: string; error?: string }> }) {
  const adult = await requireParent();
  const { checkout, error } = await searchParams;
  const supabase = await createClient();
  const [{ data: planId }, { data: plans }, { data: household }] = await Promise.all([
    supabase.rpc("household_plan", { target: adult.householdId }),
    supabase.from("plans").select("id, slug, name, description, max_children, is_free, sort_order, plan_prices(id, interval, amount_cents, is_active)").eq("is_active", true).order("sort_order"),
    supabase.from("households").select("stripe_customer_id").eq("id", adult.householdId).single(),
  ]);
  const mode = stripeMode(serverEnv().stripeSecretKey);
  const current = (plans ?? []).find((p) => p.id === planId);

  return (
    <Container className="max-w-5xl space-y-6 py-10">
      <h1 className="text-4xl">Membership</h1>
      {mode === "test" && <Notice tone="warning">Test mode: no real payments are taken. Use Stripe&apos;s test card 4242 4242 4242 4242.</Notice>}
      {mode === "unconfigured" && <Notice>Paid memberships are not open yet. Your family is on the free plan.</Notice>}
      {checkout === "success" && <Notice tone="success">Thank you. Your membership updates here as soon as Stripe confirms it.</Notice>}
      {error === "owner" && <Notice tone="error">Only the account owner can change the membership.</Notice>}
      {error === "plan" && <Notice tone="error">That plan is not available.</Notice>}
      <Card>
        <p className="text-sm font-bold text-gold-deep">Current plan</p>
        <h2 className="text-2xl">{current?.name ?? "Free"}</h2>
        <p className="text-ink-soft">{current?.description}</p>
        {household?.stripe_customer_id && mode !== "unconfigured" && (
          <form action="/api/billing/portal" method="post" className="mt-4">
            <Button variant="secondary">Manage or cancel membership</Button>
          </form>
        )}
      </Card>
      {mode !== "unconfigured" && (
        <div className="grid gap-4 md:grid-cols-3">
          {(plans ?? [])
            .filter((p) => !p.is_free && p.id !== planId)
            .map((p) => {
              const price = p.plan_prices?.find((x) => x.is_active);
              if (!price) return null;
              return (
                <Card key={p.slug} className="flex flex-col">
                  <h3 className="text-xl">{p.name}</h3>
                  <p className="mt-1 text-2xl font-bold text-royal">{formatPrice(price.amount_cents, price.interval)}</p>
                  <p className="mt-2 flex-1 text-ink-soft">{p.description}</p>
                  <form action="/api/billing/checkout" method="post" className="mt-4">
                    <input type="hidden" name="priceId" value={price.id} />
                    <Button variant="gold" className="w-full">Choose {p.name}</Button>
                  </form>
                </Card>
              );
            })}
        </div>
      )}
    </Container>
  );
}

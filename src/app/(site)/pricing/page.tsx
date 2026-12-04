import { ButtonLink, Card, Container, Notice, PageHeader } from "@/components/ui";
import { formatPrice, getPlans } from "@/lib/catalog";

export const metadata = { title: "Membership plans" };

export default async function PricingPage() {
  const plans = await getPlans();
  return (
    <>
      <PageHeader eyebrow="Membership" title="Start free. Upgrade when you are ready.">
        Every family can begin with Charm School for free. Paid memberships unlock more programs and more children as
        they are released.
      </PageHeader>
      <Container className="space-y-8 py-14">
        <Notice>
          Paid memberships are not on sale yet. Prices shown are planned and may change before launch.
        </Notice>
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {plans.map((plan) => {
            const price = plan.plan_prices?.find((p: { is_active: boolean }) => p.is_active);
            return (
              <Card key={plan.slug} className="flex flex-col">
                <h2 className="text-2xl">{plan.name}</h2>
                <p className="mt-2 text-3xl font-bold text-royal">{price ? formatPrice(price.amount_cents, price.interval) : "Free"}</p>
                <p className="mt-2 text-ink-soft">{plan.description}</p>
                <p className="mt-3 text-sm font-bold text-ink">
                  {plan.max_children === 1 ? "1 child profile" : `Up to ${plan.max_children} child profiles`}
                </p>
                <ul className="mt-4 flex-1 space-y-2 text-sm text-ink-soft">
                  {(plan.features ?? []).map((f: string) => (
                    <li key={f} className="flex gap-2">
                      <span aria-hidden="true" className="text-gold-deep">✦</span>
                      {f}
                    </li>
                  ))}
                </ul>
                <ButtonLink href="/get-started" variant={plan.is_free ? "gold" : "secondary"} className="mt-6">
                  {plan.is_free ? "Start free" : "Create an account"}
                </ButtonLink>
              </Card>
            );
          })}
        </div>
        <p className="text-sm text-ink-soft">
          Children never see prices or upgrade buttons. Only a parent can change a membership, from the parent dashboard.
        </p>
      </Container>
    </>
  );
}

# Subscription model

Plans, prices and what they unlock are rows in the database, editable by the owner in the admin center. Nothing about pricing is hardcoded.

## Plans (seeded, prices planned and subject to change)

| Plan | Price | Child profiles | Unlocks |
| --- | --- | --- | --- |
| Free | $0 | 1 | Charm School introduction, free activities, book companion pages |
| Premium | $9.99 / month | 1 | All released programs, narration, certificates |
| Family | $14.99 / month | 5 | Premium for the whole family, family dashboard |
| Annual Premium | $79.99 / year | 1 | Premium, billed yearly |

Entitlements (`plan_entitlements`): `intro_content`, `premium_programs`, `narration`, `certificates`, `family_dashboard`.

The child-profile limit is enforced by the database (`check_child_limit`). Premium programs are checked on the server before a lesson opens.

## How billing works

1. The household owner chooses a plan on Membership in the parent area.
2. The server creates a Stripe Checkout session (subscription mode) with the household id in its metadata. If no Stripe price is linked yet, it uses inline test pricing from the database.
3. Stripe redirects back; the membership changes only when Stripe's signed webhook arrives.
4. `/api/stripe/webhook` verifies the signature and applies `checkout.session.completed`, `customer.subscription.*` and `invoice.payment_failed`, exactly once (`stripe_events`).
5. `household_plan()` picks the newest active, trialing or past-due subscription, otherwise the free plan.
6. Parents manage or cancel in the Stripe customer portal.

## Books

Each illustrated edition is open to everyone, to Premium and Family plans, or to the Family plan, chosen in Manage Books. The database enforces it for the words, the pictures and the downloads. Text size, transcript, narration and keyboard reading come with every book a reader can open, on every plan.

## Safeguards

- **Test mode only.** The code refuses live keys unless `ALLOW_LIVE_BILLING=yes` is set, which needs the owner's authorization. The `live_billing` feature flag alone cannot enable charges.
- Only the household owner can start checkout.
- Child mode cannot reach billing routes, and children never see prices.
- Card data never touches our servers.

## Not yet done

- Creating Stripe products and prices and linking `stripe_price_id` (at activation).
- Trials, coupons, gift and lifetime plans (held until after launch per the proposal).
- Institutional licensing billing (tables exist behind the `institutions` flag).
- Book sales go through Amazon KDP, not this platform.

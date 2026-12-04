# Deployment guide

> **Not deployed.** Public deployment, paid services and live billing all need the owner's authorization. This guide describes the planned setup so it can be done quickly once approved.

## Environments

| Environment | Database | Payments | Who sees it |
| --- | --- | --- | --- |
| Local | Supabase CLI in Docker | Stripe test mode (optional) | Developers |
| Preview (planned) | A separate Supabase project | Stripe test mode | Owner and invited testers, password protected, `noindex` |
| Production (planned, after approval) | Production Supabase project | Stripe live mode only after authorization | Public |

## Settings

Every setting is listed in `.env.example`. Never commit real values.

| Variable | Where | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Vercel | The site's URL, used in email links and Stripe redirects |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Vercel | Safe for the browser; row-level security protects data |
| `SUPABASE_SECRET_KEY` | Vercel (server only) | Bypasses row-level security; used only by the webhook, account deletion and admin counts |
| `CHILD_MODE_SECRET` | Vercel (server only) | 32+ random characters; signs the child-mode cookie. Rotating it ends child mode on every device |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Vercel (server only) | Test keys (`sk_test_`) until live billing is authorized |
| `ALLOW_LIVE_BILLING` | Vercel | Leave unset. Set to `yes` only with the owner's written authorization |
| `PREVIEW_PASSWORD` | Host (server only) | Turns on the private preview gate: every page asks for this password first. Leave unset locally and in tests |

## Private preview (approved 2026-12-04)

The owner approved a password-protected private preview on free plans. Public launch still needs separate approval.

- **The gate** is built into the app (`src/proxy.ts`, `src/lib/preview-gate.ts`), so it works on any host and needs no paid "deployment protection". With `PREVIEW_PASSWORD` set, every page and API route sends visitors to `/preview-access` until they enter the password. The browser keeps a signed cookie for 30 days, never the password. Wrong guesses are rate limited (10 per 15 minutes per address). Only the Stripe webhook and static files skip the gate. Changing the password signs everyone out of the preview.
- **Hosting:** Vercel's free Hobby plan is for non-commercial personal use only (see vercel.com/docs/plans/hobby), so a preview of this business may need Vercel Pro (a paid plan, which needs the owner's approval) or a free host that allows commercial use, such as Netlify. The app has not yet been tried on either host.
- **Supabase free plan:** fine for a preview. Free projects pause after a week without activity and have no backups, so use test data only.
- **Steps:** create the Supabase project and apply migrations (steps 1 and 2 below), import the GitHub repository on the chosen host, set the variables above plus `PREVIEW_PASSWORD`, and keep Stripe on test keys or unset.

## Steps (once authorized)

1. **Supabase:** create a project in the US region. Run `npx supabase link --project-ref <ref>` and `npx supabase db push` to apply migrations. Load only the catalog parts of `seed.sql` that the owner approves; sample content stays labeled.
2. **Auth settings:** turn on email confirmation, set the site URL and redirect URLs to the deployed domain (`/auth/confirm`), enable TOTP MFA, set minimum password length 10, and configure a custom SMTP provider for email.
3. **Vercel:** import the repository, set the variables above for Preview and Production, enable Deployment Protection on Preview.
4. **Stripe:** in test mode, create products and prices matching `plans`, store their ids in `plan_prices.stripe_price_id`, add a webhook endpoint at `/api/stripe/webhook` for `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted` and `invoice.payment_failed`, and enable the customer portal.
5. **First owner:** sign up on the deployed site, then insert an `owner` row in `staff_roles` from the Supabase SQL editor, and set up two-step sign-in at `/admin`.
6. **Domain:** add the domain in Vercel (decision 12). Keep `robots: noindex` in `src/app/layout.tsx` until launch.
7. Run the LAUNCH_CHECKLIST before removing protection.

## Builds

`npm run build` prerenders public pages from the database, so the build needs `NEXT_PUBLIC_SUPABASE_URL` and the publishable key. Public pages refresh within minutes, or immediately when an admin publishes.

## Backups and recovery

Supabase Pro includes daily backups; point-in-time recovery is an add-on. Before launch, run a restore drill into the preview project and record it here.

## Rollback

Redeploy the previous Vercel deployment. Database migrations are forward-only; write a new migration to undo a change.

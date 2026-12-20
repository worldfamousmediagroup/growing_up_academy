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
| `NEXT_PUBLIC_SITE_URL` | Netlify | The site's URL, used in email links and Stripe redirects |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Netlify | Safe for the browser; row-level security protects data |
| `SUPABASE_SECRET_KEY` | Netlify (server only) | Bypasses row-level security; used only by the webhook, account deletion and admin counts |
| `CHILD_MODE_SECRET` | Netlify (server only) | 32+ random characters; signs the child-mode cookie. Rotating it ends child mode on every device |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Netlify (server only) | Test keys (`sk_test_`) until live billing is authorized |
| `ALLOW_LIVE_BILLING` | Netlify | Leave unset. Set to `yes` only with the owner's written authorization |
| `PREVIEW_PASSWORD` | Host (server only) | Turns on the private preview gate: every page asks for this password first. Leave unset locally and in tests |

## Private preview (approved 2026-12-04)

The owner approved a password-protected private preview on free plans. Public launch still needs separate approval.

- **The gate** is built into the app (`src/proxy.ts`, `src/lib/preview-gate.ts`), so it works on any host and needs no paid "deployment protection". With `PREVIEW_PASSWORD` set, every page and API route sends visitors to `/preview-access` until they enter the password. The browser keeps a signed cookie for 30 days, never the password. Wrong guesses are rate limited (10 per 15 minutes per address). Only the Stripe webhook and static files skip the gate. Changing the password signs everyone out of the preview.
- **Hosting:** the owner chose **Netlify's free plan** (2026-12-04). Netlify supports Next.js 16, including the proxy and Cache Components, with no special setup. `netlify.toml` only pins the build command and Node 22. The free plan has a monthly credit allowance with a hard stop: if it runs out, the site pauses until the next month rather than charging anything. A local `netlify build` of this app succeeds; the first real deploy on Netlify is the true test.
- **Supabase free plan:** fine for a preview. Free projects pause after about a week with no visits (you get an email first, and can restore it in one click) and have no backups, so use test data only.

### Preview setup, step by step

The accounts must be the owner's, so these steps are done by the owner (about 20 minutes). Nothing here costs money or needs a credit card.

1. **Supabase project.** At supabase.com, sign in with GitHub, create a project named `growing-up-academy-preview` in a US region, and save the database password it shows you in a password manager.
2. **Database secrets for GitHub.** In the GitHub repository, open Settings, then Secrets and variables, then Actions, and add three secrets:
   - `SUPABASE_PREVIEW_PROJECT_REF`: the project's reference id (the part of its URL after `/project/`).
   - `SUPABASE_PREVIEW_DB_PASSWORD`: the database password from step 1.
   - `SUPABASE_ACCESS_TOKEN`: a token from supabase.com, Account, Access Tokens.
3. **Set up the database.** In GitHub, open Actions, choose "Set up preview database", and press "Run workflow" (leave "Load the sample catalog" ticked the first time). It applies every migration and the sample programs. Run it again, unticked, after future database changes.
4. **Supabase sign-in settings.** In the Supabase dashboard, under Authentication:
   - URL Configuration: set Site URL to the Netlify address from step 6, and add `<that address>/auth/confirm` as a redirect URL.
   - Sign In / Providers, Email: set the minimum password length to 10. Supabase's built-in email only reaches members of your Supabase team and sends very few messages an hour, so for the preview either turn off "Confirm email" (test data only) or connect a free email provider such as Resend under SMTP Settings.
   - Multi-Factor: make sure TOTP (authenticator app) is enabled, for staff two-step sign-in.
5. **Keys.** In Supabase, Project Settings, API Keys: copy the project URL, the publishable key and a secret key.
6. **Netlify site.** At netlify.com, sign up on the free plan with GitHub, choose "Add new project", "Import an existing project", pick `worldfamousmediagroup/growing_up_academy` and the `main` branch. Before the first deploy, open "Add environment variables" and add:
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` from step 5.
   - `CHILD_MODE_SECRET`: 48 random characters (a password manager's generator works).
   - `PREVIEW_PASSWORD`: the password testers will type to see the site.
   - `NEXT_PUBLIC_SITE_URL`: the site's Netlify address (for example `https://growing-up-academy-preview.netlify.app`). Rename the site under Project configuration if you want a nicer address, then redeploy.
   - Leave `ALLOW_LIVE_BILLING` unset. Stripe test keys were added later (see "Stripe test mode" below).
7. **Deploy and check.** Press Deploy. When it finishes, open the address: you should see the preview password page. Enter the password, create a parent account, add a child and open the academy.
8. **Make yourself the owner.** In Supabase, open the SQL editor and run `insert into public.staff_roles (user_id, role) select id, 'owner' from auth.users where email = '<your email>';`, then set up two-step sign-in at `/admin`.

Netlify then rebuilds the preview automatically whenever a change is merged into `main`.

## Custom domains (set up 2026-12-06)

- **growingupacademy.com** is the main address on Netlify, with `www.growingupacademy.com` redirecting to it. **growingupacademy.org** (and its `www`) is added to the same Netlify site and sends visitors to the `.com` through the redirect rules in `netlify.toml`.
- DNS lives at GoDaddy (the domains' registrar). For each domain: an `A` record for `@` pointing at Netlify's load balancer `75.2.60.5`, and a `CNAME` for `www` pointing at `growing-up-academy.netlify.app`. Netlify issues the free HTTPS certificates once DNS reaches it.
- Supabase Auth: the redirect URL allow list holds `/auth/confirm` on the `.com`, the `www.com` and the old `netlify.app` address. Once HTTPS works on the `.com`, set the Supabase Site URL and Netlify's `NEXT_PUBLIC_SITE_URL` to `https://growingupacademy.com` and redeploy, so sign-in and password reset emails link to the new address.
- The preview password gate and `robots: noindex` work the same on every domain, so the site stays private until launch is approved.

## Stripe test mode (turned on 2026-12-20)

The owner asked to turn on payments. The preview now takes **test payments only** (fake cards, nobody is charged).

- **Stripe account:** "Growing Up Academy" is its own Stripe account, separate from the owner's other businesses. All work uses its **sandbox** ("Growing Up Academy sandbox"). The live account is not connected to the site.
- **Webhook:** sandbox event destination `growing-up-academy-site` sends `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted` and `invoice.payment_failed` to `https://growingupacademy.com/api/stripe/webhook`.
- **Customer portal:** saved in the sandbox with Stripe's defaults (update card, invoices, cancel at the end of the billing period).
- **Netlify:** `STRIPE_SECRET_KEY` (an `sk_test_` key) and `STRIPE_WEBHOOK_SECRET` (the destination's signing secret) are set, entered by the owner. `ALLOW_LIVE_BILLING` stays unset, so a live key would be refused.
- **Netlify visibility:** Netlify's own "Team protection" sent every request, Stripe's included, to a Netlify sign-in page, so webhooks could never arrive. With the owner's approval it now applies to **Deploy Previews only**. The production site is still behind the app's own `PREVIEW_PASSWORD` gate, which lets only the signed Stripe webhook and static files through.
- **Prices:** no Stripe products yet. Checkout uses the prices in `plan_prices` (inline test pricing). Create products and link `stripe_price_id` before going live.
- **Going live** needs the owner's explicit authorization: live keys, a live webhook destination and portal, products, then `ALLOW_LIVE_BILLING=yes`.

## Steps (once authorized)

1. **Supabase:** create a project in the US region. Run `npx supabase link --project-ref <ref>` and `npx supabase db push` to apply migrations. Load only the catalog parts of `seed.sql` that the owner approves; sample content stays labeled.
2. **Auth settings:** turn on email confirmation, set the site URL and redirect URLs to the deployed domain (`/auth/confirm`), enable TOTP MFA, set minimum password length 10, and configure a custom SMTP provider for email.
3. **Host:** import the repository, set the variables above, and keep `PREVIEW_PASSWORD` set until launch is approved.
4. **Stripe:** in test mode, create products and prices matching `plans`, store their ids in `plan_prices.stripe_price_id`, add a webhook endpoint at `/api/stripe/webhook` for `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted` and `invoice.payment_failed`, and enable the customer portal.
5. **First owner:** sign up on the deployed site, then insert an `owner` row in `staff_roles` from the Supabase SQL editor, and set up two-step sign-in at `/admin`.
6. **Domain:** add the domain on the host (decision 12). Keep `robots: noindex` in `src/app/layout.tsx` until launch.
7. Run the LAUNCH_CHECKLIST before removing protection.

## Builds

`npm run build` prerenders public pages from the database, so the build needs `NEXT_PUBLIC_SUPABASE_URL` and the publishable key. Public pages refresh within minutes, or immediately when an admin publishes.

## Backups and recovery

Supabase Pro includes daily backups; point-in-time recovery is an add-on. Before launch, run a restore drill into the preview project and record it here.

## Rollback

On Netlify, open Deploys and choose "Publish deploy" on the previous good deploy. Database migrations are forward-only; write a new migration to undo a change.

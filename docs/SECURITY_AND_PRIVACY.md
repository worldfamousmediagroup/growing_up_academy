# Security and privacy

> Nothing in this repository is a claim of legal compliance. The platform is designed around children's privacy rules, including the amended COPPA Rule (compliance date April 22, 2026), but policies, the consent method and data handling must be reviewed by a children's privacy attorney before launch.

## What we collect

| Data | From | Why | Kept until |
| --- | --- | --- | --- |
| Parent name, email, password (hashed by Supabase Auth) | Parent | Account | Account deletion |
| Consent record: signer name, method, notice version, time | Parent | Proof of parental consent | Account deletion (retention period to be confirmed by counsel) |
| Child nickname, birth year, division, preset avatar, optional interests | Parent | Age-appropriate content | Profile deletion |
| Lesson progress, challenge status, short reflections, awards | Child, inside the household | Learning and parent review | Profile deletion |
| Money Lab simulator jars (pretend coins only, never real money) | Child, inside the household | Lets the child continue the game | Profile deletion |
| Stripe customer reference | Stripe | Membership | Account deletion (card data stays with Stripe) |

**Never collected:** a child's full name, email, phone, address, school, precise location, photos, video, voice recordings, contacts or advertising identifiers.

**Never built:** public child profiles, chat, messaging, public leaderboards, location tracking, behavioral advertising, sale of data, child-facing AI.

## Consent

- A child profile cannot exist before consent: the database rejects the insert unless the household has an active consent record (tested).
- The parent reads a direct notice, confirms they are the parent or legal guardian, agrees, and signs with their name. The notice version is recorded.
- **Method in development:** recorded as `email_plus`. **The launch method is pending** the owner's decision 8 and legal review (recommended: small card verification through Stripe).
- Parents can revoke consent in Settings; this blocks new child profiles.

## Parent and child separation

- Children never have credentials. A parent opens the child's profile, which **signs the parent out on that device** and leaves only a child session: a random token in a signed, httpOnly cookie, stored in the database as a hash, valid for up to 12 hours.
- The child token can only do what a child may do, through a fixed set of database functions: see the child's own nickname, avatar, progress, challenges and trophies, record lesson progress, start a challenge and send it for review. It cannot read the household, other children, settings or billing, and cannot approve anything.
- Child sessions end when the parent leaves child mode, signs in again on the device, after 12 hours, or when the household's consent is revoked. A copied cookie stops working once the session ends.
- In child mode the proxy and the server both refuse parent, admin, billing and account routes. Leaving requires the password of the grown-up who opened it; their email is looked up on the server and never sent to the device.
- Children never see prices or upgrade prompts. Locked programs say "Ask your grown-up".
- Child pages can only record progress and send a challenge for review. Approval is only possible from the parent area and the database requires the reviewer to be an adult in the household.

## Abuse protection

- Rate limits, counted in the database so they hold across servers. Keys are hashes, so no IP address or email is stored:
  - sign-in: 20 tries per 15 minutes per network address, and 8 per 15 minutes per email;
  - sign-up: 10 per hour per address (families on shared school or office networks);
  - password reset: 5 per hour per address, and 3 per hour per email;
  - contact and school inquiries: 5 per hour per address;
  - leaving child mode: 5 password tries per 15 minutes per device session.
- Hidden "honeypot" fields on sign-up and contact catch simple bots.
- Supabase Auth applies its own limits on sign-in, sign-up and emails as well.
- If the limiter itself is unavailable, attempts are allowed (and logged), so a database hiccup cannot lock families out. Supabase's own limits still apply then.

## Access control

- Row-level security on every table; server-side checks on every action; input validated with zod.
- Staff roles: owner, content editor, content reviewer, support. Staff powers require a session that completed two-step sign-in (TOTP, assurance level aal2), enforced inside the database.
- The service-role key is used only for verified Stripe webhooks, account deletion, aggregate admin counts and fetching a book file after the database has said this reader may have it.
- Admin changes, consent, child and account events are written to an append-only audit log.

## Data rights

- **Export:** Settings, "Download all our data" returns the family's data as JSON and records a data request.
- **Delete a child:** deletes the profile and all of its progress, submissions and awards (cascade), records a data request.
- **Delete the account:** requires the password; deletes the user and, for the household owner, the household and every child.
- Backup retention and the deletion window will be set with the hosting plan and confirmed by counsel.

## Application security

- Security headers on every response: Content-Security-Policy (no third-party scripts or frames), X-Frame-Options DENY, nosniff, strict referrer policy, Permissions-Policy denying camera, microphone and geolocation.
- No third-party analytics, ad pixels or session recording anywhere.
- Fonts and images are self-hosted.
- Open redirects blocked on sign-in and email links; QR destinations must be same-site paths.
- Stripe webhooks verify signatures; events are applied exactly once.
- Live Stripe keys are refused unless live billing is explicitly authorized.
- Secrets live in environment variables only; `.env.local` is ignored by git.

## Not yet in place (planned before launch)

- A managed bot challenge (for example Cloudflare Turnstile, which has a free tier) on sign-up and contact if abuse appears; needs an account and your approval.
- Picture PIN for children (column exists, not used yet).
- Production email provider, monitoring and alerting, backups and restore drill.
- Penetration test or independent security review.
- Written incident response plan and data processing inventory (drafts to come with deployment).
- Legal review of the privacy policy, children's privacy notice and terms (pages are marked as drafts).

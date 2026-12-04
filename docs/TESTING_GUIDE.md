# Testing guide

A feature counts as done only when it is implemented and covered by a passing test.

## Suites

| Suite | Command | What it covers | Count |
| --- | --- | --- | --- |
| Lint and types | `npm run lint && npm run typecheck` | ESLint (Next.js rules), TypeScript strict | |
| Unit | `npm test` | nickname rules, divisions and birth years, child-mode cookie signing and expiry, adult-only routes, rate-limit keys, storybook and quiz content schema (all five sample books checked page by page), lesson editor format, content workflow, avatars, Stripe key modes, live-billing guard, Money Masters content and the pretend-money simulator, Confidence Academy and Emotional Intelligence, Digital Citizenship, Everyday Independence, Leadership Academy, Young Entrepreneurs, Healthy Habits, Friendships and Relationships, Safety and Awareness, Resilience and Mindset and Community and Compassion content, lesson slugs unique across programs, private preview gate, Every Ability learning profiles (defaults, presets, form parsing, page attributes, lesson versions, step-by-step) | 189 tests (incl. billing) |
| Billing integration | `npm test` (needs local Supabase) | Stripe webhook events applied once, duplicates ignored, cancel returns to free plan, failed events can retry | in the 117 |
| Database | `npm run test:db` | family isolation, consent before children, plan child limit, cross-household reviews refused, staff need two-step sign-in, audit log hidden, badge awards, child sessions (own child only, no table access, live lessons only, ended or consent-revoked sessions refused), rate limiter, reading progress and quiz results, certificates issued once per badge and level, diploma at Gold, graduation status, Money Masters premium checks, simulator bounds, badges and levels counted per program, Confidence Academy, Emotional Intelligence, Digital Citizenship, Everyday Independence, Leadership Academy, Young Entrepreneurs, Healthy Habits, Friendships and Relationships, Safety and Awareness, Resilience and Mindset and Community and Compassion premium checks and their own badges, Every Ability profiles, support levels and goals private to the household (not even support staff), no diagnosis column, child device reads only its own settings, draft lesson versions hidden, only reviewers record sign-offs | 203 assertions |
| End-to-end | `npm run test:e2e` | sign-up, consent, add child (validation), child mode, lesson completion, blocked parent and billing routes, parent signed out in child mode, password exit, ended session cannot be reused, sign-in rate limit, free-plan child limit, signed-out redirects, staff two-step sign-in, editor cannot publish or change live lessons, lesson versioning, owner-only pages, parents kept out of admin, reading Book One with a decision retry and resume, quiz games, parent progress view, QR companion page, table-setting game, graduation progress, ceremony and printable diploma, Money Masters lesson and quiz, Coin Jar simulator saved across a reload, Money Lab closed for a free family, Confidence Center picture game and challenges, Confidence Center closed for a free family, Emotional Intelligence feelings game and challenges, Emotional Intelligence Center closed for a free family, Digital Safety Center game and challenges, Digital Safety Center closed for a free family, Independence Workshop game and challenges, Independence Workshop closed for a free family, Leadership Hall game and challenges, Leadership Hall closed for a free family, Entrepreneur Center game and challenges, Entrepreneur Center closed for a free family, Wellness Center game and challenges, Wellness Center closed for a free family, Friendship Lounge game and challenges, Friendship Lounge closed for a free family, Safety Station game and challenges, Safety Station closed for a free family, Growth Tower game and challenges, Growth Tower closed for a free family, Kindness Garden game and challenges, Kindness Garden closed for a free family, Every Ability learning settings and presets adapting the student area, simple home screen, comfort controls, Calm Corner, simplified one-step lesson, editor saves a draft lesson version, automated axe accessibility checks (WCAG 2.2 A/AA rules) on the new pages | 38 tests |

End-to-end tests run at **iPad (gen 7) landscape** size, the primary device for children.

## Running locally

```bash
npx supabase start
npx supabase db reset           # fresh schema and seed
npm test
npm run test:db
npm run build
npm run test:e2e                # starts `next start` on port 3000
```

If Playwright's own browser is not installed, either run `npx playwright install chromium` or point it at an existing Chromium with `PLAYWRIGHT_CHROMIUM_PATH=/path/to/chromium`.

Note: after changing `supabase/config.jsonc` (for example the MFA settings) run `npx supabase stop && npx supabase start`, because Auth settings are applied when its container starts.

## Continuous integration

`.github/workflows/ci.yml` runs on every pull request: install, lint, typecheck, start Supabase, database tests, write a local-only `.env.local`, unit tests, build, end-to-end tests. It uses only local services; no secrets are needed.

## Still to test (planned)

- Manual accessibility testing (VoiceOver on iPad, keyboard only, 200% zoom, switch access) and testing with disabled children and adults. Automated axe checks cover the Every Ability pages only so far.
- Performance budgets on a low-end tablet.
- Phone and laptop end-to-end projects.
- Live Stripe test-mode checkout with a test webhook (needs a Stripe test account; see DEPLOYMENT_GUIDE).
- Family usability testing before launch.

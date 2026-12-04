# Development progress

Updated 2026-12-04. "Done" means implemented **and** covered by a passing test. "Built, not yet tested" means the code exists and builds but has no automated test yet. Nothing is deployed.

## Phase One: platform foundation

| Area | Status | Notes |
| --- | --- | --- |
| Private repository, CI workflow, `.env.example` | Done | CI added; first run happens on the pull request |
| Brand implementation (approved logo unaltered, palette, fonts) | Done | No favicon or app icon until a derivative is approved |
| Design system (tokens, components, division themes, reduced motion, text size) | Done | |
| Public website (all brief pages, demo, QR redirects) | Done | Built and rendered; homepage checked at iPad size; legal pages marked draft for review |
| Contact and school inquiry forms | Built, not yet tested | Store support tickets; honeypot and rate limit (limiter tested on sign-in) |
| Parent registration, sign-in, sign-out, password reset | Done | E2E tested (sign-up, sign-in); reset email verified only locally |
| Consent architecture | Done | Database-enforced, E2E and database tested. Launch method needs approval |
| Child profiles (nickname rules, birth year, avatar, interests, edit, delete) | Done | E2E and unit tested |
| Plan child-profile limit | Done | Database and E2E tested |
| Child mode (open, guard, password exit) | Done | Restricted child session: parent signed out on the device, token limited to child actions. Database and E2E tested |
| Student campus (data-driven map, list alternative, building states) | Done | E2E tested at iPad size; sample map art |
| Lesson reader and progress | Done | E2E tested |
| Real-world challenges and parent approvals | Done | Workflow built and database tested; handbook achievements are drafts, so children see none until published |
| Badge and level awards | Done | Database trigger, database tested |
| Trophy room | Built, not yet tested | Renders awards; certificates planned |
| Parent dashboard, calendar, resources, printable checklists, settings | Dashboard done; others built, not yet tested | Dashboard E2E tested; calendar and checklists verified by build only |
| Data export, child deletion, account deletion | Built, not yet tested | Built; export and account deletion not yet covered by an automated test |
| Admin center with two-step sign-in | Done | E2E tested (enroll, verify, role limits) |
| Curriculum management (workflow, versions, rollback) | Editor workflow done; reviewer publish and rollback built, not yet tested | E2E tested for editors |
| Campus, characters, plans, flags, QR, media queue, brand assets, support, audit log | Built, not yet tested | Built; QR and plans not yet covered by an automated test |
| Subscription infrastructure (Stripe test mode) | In progress | Webhook logic tested against the local database; checkout and portal need a Stripe test account to test end to end |
| Media management | In progress | Production queue and asset approval done; file uploads to storage planned |
| Security headers and CSP | Done | Verified in the end-to-end run (pages work under the policy) |
| Rate limiting and bot protection | Done (managed challenge not added) | Sign-in, sign-up, reset, contact, child-mode exit; honeypots on sign-up and contact. Sign-in limit E2E tested, limiter database tested |
| Picture PIN for children | Planned | Optional, column exists |
| Email notifications (approvals, weekly report, reminders) | Planned | Preferences stored; no email provider connected |
| Localization | Planned | Table exists; English only |
| Institutions | Planned | Tables exist behind a flag |

## Needs the owner's approval

- Decisions 5 to 12 in the proposal (palette finalization, character art, voices, consent method, legal review, market, prices, domain and marketing budget).
- Any logo derivative (favicon, app icon, light version).
- Publishing the handbook achievements (currently drafts from the brief).
- Paid services, public deployment and live billing.

## Next (Phase Two)

The First Class storybook engine and pages, first 20 achievements published, Manners and Respect badges, visual quizzes, narration.

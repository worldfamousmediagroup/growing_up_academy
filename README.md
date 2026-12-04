# Growing Up Academy

**Ready for Life.** An interactive academy that teaches children ages 7 to 17 the lessons of life, not just the lessons of school: manners, kindness, confidence, money, emotions, digital safety, independence and, later, preparing for adult life.

Charm School Kids is the publishing franchise inside the academy, Charm School is its first program, the Charm Crew are its recurring characters, and the Official Achievement Handbook is its real-world achievement system.

> **Status: Phase One (platform foundation), in development.** Nothing is deployed publicly, Stripe runs in test mode only, and all lessons, stories and artwork are clearly labeled samples or placeholders until they are approved. See [DEVELOPMENT_PROGRESS.md](docs/DEVELOPMENT_PROGRESS.md).

## What is here

- **Public website**: homepage with the interactive True Charm demo, programs, divisions, Charm Crew, books and QR companion pages, handbook, badges, parents, schools, pricing, free activities, FAQ, contact, and draft legal pages.
- **Parent area**: sign-up (adults only), direct notice and consent before any child data, child profiles (nickname, birth year, preset avatar), child mode for the tablet, achievement approvals, family calendar, resources, printable checklists, membership (Stripe test mode), notification settings, data export, and child and account deletion.
- **Student area**: data-driven campus map with an accessible list, program buildings, lesson reader with progress, real-world challenges sent to a grown-up for approval, trophy room. No prices, ads, chat or AI.
- **Admin center**: mandatory two-step sign-in (TOTP); curriculum with a draft, review and publish workflow, versioning and rollback; campus, characters, plans and prices, feature flags, permanent book QR codes, media production queue, brand assets, support tickets and an append-only audit log.
- **Database**: Postgres on Supabase with row-level security on every table, consent enforced in the database, plan limits and badge awards computed in the database.

## Run it locally

Requirements: Node 22, Docker, and the Supabase CLI (installed as a dev dependency).

```bash
npm install
npx supabase start            # local Postgres, Auth and Mailpit in Docker
cp .env.example .env.local    # then fill in the values printed by `npx supabase status`
                              # and a random CHILD_MODE_SECRET (openssl rand -base64 48)
npm run build && npm start    # or: npm run dev
```

Open http://localhost:3000. Local emails (sign-up, password reset) appear in Mailpit at http://127.0.0.1:54324.

To make yourself an administrator locally, sign up, then run in `npx supabase db` psql or the SQL editor:

```sql
insert into public.staff_roles (user_id, role)
select id, 'owner' from auth.users where email = 'you@example.com';
```

The first visit to `/admin` asks you to set up two-step sign-in with an authenticator app.

## Tests

```bash
npm run lint && npm run typecheck
npm test              # unit and billing integration tests (Vitest)
npm run test:db       # database tests (pgTAP): family isolation, staff permissions, awards
npm run test:e2e      # end-to-end tests (Playwright, iPad-sized)
```

See [TESTING_GUIDE.md](docs/TESTING_GUIDE.md).

## Documentation

| Document | What it covers |
| --- | --- |
| [PROJECT_VISION](docs/PROJECT_VISION.md) | Mission, audience and principles |
| [BRAND_GUIDELINES](docs/BRAND_GUIDELINES.md) | Brand hierarchy, logo rules, palette, type |
| [TECHNICAL_ARCHITECTURE](docs/TECHNICAL_ARCHITECTURE.md) | Stack, structure and request flow |
| [DATABASE_SCHEMA](docs/DATABASE_SCHEMA.md) | Tables, security helpers and policies |
| [CURRICULUM_STRUCTURE](docs/CURRICULUM_STRUCTURE.md) | Programs, divisions, courses, lessons, handbook |
| [CHARACTER_BIBLE](docs/CHARACTER_BIBLE.md) | The Charm Crew and approval rules |
| [CONTENT_PRODUCTION_GUIDE](docs/CONTENT_PRODUCTION_GUIDE.md) | How content is written, reviewed and published |
| [SECURITY_AND_PRIVACY](docs/SECURITY_AND_PRIVACY.md) | Child safety, data, consent and security controls |
| [SUBSCRIPTION_MODEL](docs/SUBSCRIPTION_MODEL.md) | Plans, entitlements and Stripe |
| [DEVELOPMENT_ROADMAP](docs/DEVELOPMENT_ROADMAP.md) | Phases One to Six |
| [OPERATING_COSTS](docs/OPERATING_COSTS.md) | Cost and revenue estimates by scale |
| [TESTING_GUIDE](docs/TESTING_GUIDE.md) | Test suites and how to run them |
| [DEPLOYMENT_GUIDE](docs/DEPLOYMENT_GUIDE.md) | How a deployment will work, once authorized |
| [ADMIN_USER_GUIDE](docs/ADMIN_USER_GUIDE.md) | Using the admin center |
| [LAUNCH_CHECKLIST](docs/LAUNCH_CHECKLIST.md) | Everything required before launch |
| [DEVELOPMENT_PROGRESS](docs/DEVELOPMENT_PROGRESS.md) | What is done, in progress, planned or awaiting approval |

The master brief is kept at [docs/brief/MASTER_BRIEF.md](docs/brief/MASTER_BRIEF.md).

## Rules for this repository

- Never commit keys or credentials. `.env.local` is ignored; `.env.example` lists every setting.
- Do not deploy publicly, enable live billing or buy services without the owner's authorization.
- The approved logo (`public/brand/growing-up-academy-logo-primary.png`) is never altered. Any derivative needs approval first.
- Children's information is never sent to AI providers.
- Unapproved educational content is never published; samples are labeled as samples.

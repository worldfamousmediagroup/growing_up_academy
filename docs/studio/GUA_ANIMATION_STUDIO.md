# Growing Up Academy Animation Studio

> **Paused on 2026-12-17.** Jay asked to "get rid of the animation studio for now". `STUDIO_PAUSED` in `src/lib/studio/constants.ts` is `true`: the Studio link is gone from the admin menu, every `/admin/studio` page answers "not found" for everyone (owner included), and a producer-only account is sent to the parent area. Code, docs, migrations and Studio data are all kept. To bring it back, set `STUDIO_PAUSED` to `false` (with Jay's OK).

The Animation Studio is a **private staff feature** for producing **Growing Up Academy TV**, our original animated series. It lives at `/admin/studio`. Growing Up Academy already exists; the Studio is an addition and changes nothing for students, parents, the 3D Academy World, pricing or permissions.

Approved plan: Claude Doc "Animation Studio and Growing Up Academy TV: audit and proposal" (2026-12-08). Jay approved all 12 recommendations on 2026-12-08.

## Rules that never change

- **Two separate experiences.** Growing Up Academy World is interactive real-time 3D for students and stays intact. Growing Up Academy TV is cinematic, director-controlled animation viewed as ordinary video. They may share characters and curriculum, never quality targets: TV gets its own cinematic assets.
- **Look.** Premium cinematic animation as in `design/references/tv-visual-reference.png`: soft rounded original characters, expressive eyes, detailed hair, warm sunlight, soft shadows, gentle depth of field. Never Roblox- or Minecraft-like, blocky, low-poly, stiff, game-camera or slideshow. The reference guides quality and lighting only; it is not a design to copy.
- **Characters stay themselves.** Locked character identities (bible, sheets, voice) are used on every generation; AI consistency is never guaranteed, so every scene gets a human check.
- **Child safety and accuracy.** No child, parent or family data is ever sent to an AI provider. Every episode passes educational and accessibility review. See `GUA_CONTENT_SAFETY.md`.
- **Costs are controlled.** Every job checks the owner's limits first and every charge is recorded. See `GUA_PRODUCTION_COSTS.md`.
- **People approve.** Nothing is published, bought or connected without the owner. "Published" can only be set by the Publishing Center (Phase 9), never by hand, enforced in the database.

## Access

| Role | Can |
| --- | --- |
| `owner` | Everything, including limits, asset approval, final approval |
| `producer` | Works only in the Studio. Any other admin page sends them to `/admin/studio`. Cannot change limits, approve assets or give final approval |
| other staff, parents | No access (row-level security) |

All access needs two-step sign-in (aal2). The `animation_studio` feature flag hides the Studio from everyone when off.

## What exists (Phase 2, migration `20261208000200`)

| Section | Route | Status |
| --- | --- | --- |
| Production Dashboard | `/admin/studio` | Working |
| Series & Episodes | `/admin/studio/series`, `/series/[slug]`, `/episodes/[id]` | Working: series bible, seasons, episodes, 11 production stages |
| AI Director | `/admin/studio/director` | Working once `ANTHROPIC_API_KEY` is set (Claude Opus 5.5, budget-checked, history per episode) |
| Asset Library | `/admin/studio/assets` | Working: metadata records (license, source, cost, approval); file upload comes with video storage |
| Render Queue | `/admin/studio/queue` | Lists jobs; workers arrive in Phases 4 and 5 |
| Cost Management | `/admin/studio/costs` | Working: limits, ledger, estimate calculator |
| Settings | `/admin/studio/settings` | Working: connection status, roles, rules |

Tables: `studio_series`, `studio_seasons`, `studio_episodes`, `studio_assets`, `studio_jobs`, `studio_budget_settings`, `studio_cost_ledger`, `studio_director_messages`. Code: `src/app/admin/studio/`, `src/lib/studio/`, `src/components/studio/`. Tests: `tests/unit/animation-studio.test.ts`, `supabase/tests/database/29_animation_studio.test.sql`, `tests/e2e/animation-studio.spec.ts`.

Seeded: series "Growing Up Academy: The Charm Crew", Season One with Jay's 12 titles (working pitches, not approved scripts), pilot "The Power of Sharing" (Charm School, Jordan, Maya, Cameron, Sofia, Ms. Grace, academy playground), starting limit $150 a month.

## Provider keys

Keys live only in the server environment (Netlify environment variables), never in the database or browser: `ANTHROPIC_API_KEY`, `RUNWAYML_API_SECRET`, `ELEVENLABS_API_KEY`, `YOUTUBE_OAUTH_CLIENT_ID`. Each is added only after the owner opens and approves that account.

## Roadmap

1. Audit and proposal (done)
2. Studio foundation (this phase)
3. Script Studio and Storyboard Studio
4. Character Studio (locked cinematic sheets), Blender cinematic tier and scene templates, local render worker, Render Queue workers
5. Voice Studio, lip sync, AI video providers (Runway API), hybrid scenes
6. 15 to 30 second cinematic test, owner approval gate
7. Video editor and assembly, Automatic Mode
8. Pilot "The Power of Sharing"
9. Thumbnail Studio, Shorts Studio, Publishing Center (YouTube), lesson repurposing
10. Automation and scaling

## Applying to the preview database

Run `20261208000100_studio_producer_role.sql` first, on its own, then `20261208000200_animation_studio_foundation.sql` (Postgres cannot use a new enum value in the same transaction that adds it). On the preview the Crew and programs already exist, so the migration links the cast and programs itself.

# Growing Up Academy World

*Explore. Learn. Grow. Achieve.*

Academy World is the optional **3D Adventure Mode** of Growing Up Academy. It is a second way into the same lessons, progress, plan, achievements and settings. **Classic Learning Mode** (the illustrated student dashboard) stays the main way in and works with no 3D at all.

Approved plan: the Claude Doc "Growing Up Academy World: Technical & Visual Implementation Plan" (2026-12-04), all 10 recommendations approved by Jay the same day.

## Rules that never change

- Optional: no lesson, badge or plan goal ever requires 3D. Every mission also runs as plain 2D cards.
- One record: progress, achievements, stars and settings live in the existing tables, shared by both modes.
- Private and single-player: no chat, multiplayer, trading, user-made content, ads, real-money purchases, random rewards or AI conversations. Public multiplayer needs separate approval.
- Accessibility is built in from Phase One and free on every plan.
- Every environment teaches a real curriculum objective.
- Every asset follows the approved visual identity, is original or CC0, and is labeled draft until Jay approves it.
- Blender runs only on the build side, never on the website.

## Status

| Phase | What | Status |
| --- | --- | --- |
| 1 | Engine, Blender pipeline, comfort and graphics settings, draft courtyard, `academy_world` flag | Merged (PR #32) |
| 2 | First playable: restaurant, "A Seat at the Table" mission, saving, stamp, parent panel | Merged (PR #34) |
| 3 | Campus ring with every building, map travel, dashboard entry; then Avatar Studio and draft 3D Crew | In progress |
| 4-8 | Adventures, every district, Every Ability adventures, rewards, admin tools | Planned |

## Where things are

| Path | What |
| --- | --- |
| `scripts/blender/` | Blender Python: shared library (`gua_lib.py`), one builder per asset, `build_all.py` |
| `scripts/asset-export/optimize.mjs` | Compresses Blender's export, extracts colliders and markers, updates the registry |
| `scripts/asset-validation/` | Budgets and the GLB checker |
| `assets/3d/source/blender/` | Editable `.blend` sources (compressed) |
| `assets/3d/manifests/assets.json` | The asset registry |
| `public/world/models/`, `public/world/thumbnails/` | Files the browser downloads |
| `src/world/` | The 3D world: `engine/`, `accessibility/`, `controllers/`, `characters/`, `scenes/`, `components/` |
| `src/app/student/world/` | The page children open (404 while the flag is off) |
| `src/app/design-fixtures/world/` | Database-free test page, only when `WORLD_FIXTURES=on` |

## Turning it on

Admin > Feature flags > `academy_world`. Keep it off for children until Jay approves the first playable. The flag also applies to the preview site once the migration `20261204003100_academy_world_flag.sql` is applied there.

## Other documents

[BLENDER_ASSET_PIPELINE.md](BLENDER_ASSET_PIPELINE.md) · [3D_CHARACTER_GUIDELINES.md](3D_CHARACTER_GUIDELINES.md) · [WORLD_DESIGN_SYSTEM.md](WORLD_DESIGN_SYSTEM.md) · [EDUCATIONAL_MISSION_ENGINE.md](EDUCATIONAL_MISSION_ENGINE.md) · [3D_ACCESSIBILITY_GUIDELINES.md](3D_ACCESSIBILITY_GUIDELINES.md) · [WORLD_PERFORMANCE_BUDGETS.md](WORLD_PERFORMANCE_BUDGETS.md) · [WORLD_SECURITY_REQUIREMENTS.md](WORLD_SECURITY_REQUIREMENTS.md) · [WORLD_DEVELOPMENT_ROADMAP.md](WORLD_DEVELOPMENT_ROADMAP.md)

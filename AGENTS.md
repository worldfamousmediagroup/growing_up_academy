<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Growing Up Academy World (3D Adventure Mode)

Read `docs/world/GROWING_UP_ACADEMY_WORLD.md` before touching `src/world/`, `scripts/blender/` or `assets/3d/`.

- Academy World is an optional, integrated learning experience. Classic Learning Mode must always stay available and complete.
- Educational progress, achievements, plans, stars and settings are shared between modes; never add a second record of them.
- Blender (the `bpy` module) is the official 3D asset tool. It runs only on the build side, never on the website.
- Every 3D asset follows the approved visual identity (`docs/world/WORLD_DESIGN_SYSTEM.md`), is original or CC0, is registered in `assets/3d/manifests/assets.json`, and stays labeled draft until Jay approves it.
- Accessibility is mandatory: every mission has a no-3D path and every setting is free on every plan.
- Child safety comes first: no multiplayer, chat, AI conversations, user content, ads or real-money purchases. Public multiplayer requires separate approval.
- Every new environment must have a meaningful curriculum objective.

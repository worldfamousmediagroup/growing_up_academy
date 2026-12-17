@AGENTS.md

# Growing Up Academy: standing project instructions

All Growing Up Academy pages, components, features, and future development must follow the approved Growing Up Academy design references and centralized design system. Do not introduce unrelated visual styles or generic interface templates.

- Design rules, tokens and components: `GROWING_UP_ACADEMY_DESIGN_SYSTEM.md`.
- Approved references: `design/references/` (the student dashboard reference wins where they differ).
- Shared components: `src/components/gua/`. Live preview for staff: `/admin/design-system`.
- Missing artwork and how to make it: `design/documentation/ASSET_INVENTORY.md`.
- Project docs: `docs/` (brief, brand, characters, Every Ability, security and privacy).

## Growing Up Academy Animation Studio and Growing Up Academy TV

**Paused by Jay on 2026-12-17** (`STUDIO_PAUSED` in `src/lib/studio/constants.ts`): hidden and not found for everyone; do not switch it back on without Jay. Read `docs/studio/GUA_ANIMATION_STUDIO.md` before touching `src/app/admin/studio/`, `src/lib/studio/` or `src/components/studio/`.

- Growing Up Academy already exists. The Animation Studio is an additional private staff feature (owner and `producer` only, two-step sign-in), not a rebuild.
- The interactive 3D Academy World must stay intact. Growing Up Academy TV is cinematic animated storytelling viewed as ordinary video, with its own cinematic-quality assets.
- Roblox-, Minecraft-, blocky, low-poly, game-camera or slideshow looks are not acceptable for cartoons. `design/references/tv-visual-reference.png` sets the cinematic quality, lighting and finish direction (original designs only; never copy it).
- Approved character identities must stay consistent across every episode, scene, thumbnail and Short.
- Educational accuracy and child safety are mandatory (`docs/studio/GUA_CONTENT_SAFETY.md`). No child or family data ever goes to an AI provider.
- Production costs are controlled by the owner's limits and recorded (`docs/studio/GUA_PRODUCTION_COSTS.md`). Nothing is bought or connected without Jay.
- Publishing requires human approval: "published" is set only by the Publishing Center after the owner approves.

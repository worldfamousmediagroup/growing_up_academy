# World development roadmap

Each phase is one or more PRs that Jay approves. Estimates are Claude build time; art and expert review usually set the real pace.

| Phase | Scope | Estimate |
| --- | --- | --- |
| 1. Technical foundation | 3D engine, Blender pipeline and checks, graphics levels, comfort settings, draft courtyard, flag, docs | 2 to 3 days |
| 2. First playable | Restaurant, draft Ms. Grace, "A Seat at the Table" mission engine and mission, saving, badge, parent panel, `world_preferences`, dashboard entry (after redesign PR #30 merges), iPad test | 3 to 5 days |
| 3. Official campus | Main building, plaza, district exteriors, campus map, travel, Avatar Studio, draft Crew models | 2 to 3 weeks |
| 4. Core adventures | Grocery Store, My First Business, Responsibility at Home, A Heart of Gold | 2 to 3 weeks |
| 5. Complete world | Remaining districts tied to all 14 programs | 4 to 6 weeks |
| 6. Every Ability | 10 adaptive adventures, switch scanning, visual routines | 3 to 4 weeks |
| 7. Rewards | Academy Stars earn-only ledger (cosmetics only), wardrobe, Clubhouse, Trophy Hall, Graduation Auditorium | 3 to 4 weeks |
| 8. Admin | Mission builder, dialogue manager, 3D asset studio, review and publishing | 3 to 4 weeks |
| 9. Future | Desktop app, native apps, seasonal worlds, family co-op: each needs separate approval | - |

## Status

- Phase One merged (PR #32).
- Phase Two merged (PR #34): restaurant, draft Ms. Grace, "A Seat at the Table" in 3D and picture cards, saving, stamp, parent page with the 3D switch, `world_preferences`.
- Phase Three, in three PRs: (1) the campus: every campus place from `campus_locations` stands around a ring road (`scripts/blender/campus_districts.py`), with a name board, a door that follows the 2D campus rules (`src/lib/campus-unlock.ts`, same words) and "Go there" on My Map; plus the dashboard entry (a card on the regular dashboard and a tile on the simplified one, only when the flag is on and 3D is allowed). (1) merged as PR #37. (2) Avatar Studio: one studio in 2D (`/student/settings`) and 3D (the avatar panel turns the child to face the camera), saving the same `child_profiles.avatar` the grown-up sets through `child_set_avatar` (preset parts only, checked by `avatar_is_valid`, migration `20261205001000`); every hair style and extra open to every child (decision 6), the look's own styles listed first; merged as PR #39. (3) Draft 3D Crew: Jordan, Maya, Cameron, Sofia and Elijah (`scripts/blender/build_crew.py`, same four-part body and animations as Ms. Grace) stand around the Welcome Plaza (`src/world/crew.ts`), turn toward the child, wave hello, say a few scripted lines (draft wording) and offer "Go to" a building that fits their story. Labeled draft until Jay approves the looks.
- Phase Four, core adventures, one PR each: (1) The Grocery Store Challenge: the Academy Market (`scripts/blender/build_grocery.py`) behind the Money Lab door, draft Cameron as host, needs and wants, comparing prices, a pretend $10 basket, adding the total, counting change and thanking the cashier (Premium, migration `20261205002000`). (2) My First Business (lemonade stand), (3) Responsibility at Home (bedroom), (4) A Heart of Gold (playground) follow.

## Approved decisions (2026-12-04)

1. First playable as above. 2. Blender runs in the cloud workspace and GitHub, not on Jay's PC. 3. Draft Crew now; artist for Ms. Grace later with a separate budget. 4. Ms. Grace is the first 3D character. 5. Netlify serves files now; Cloudflare R2 past about 1,000 students (ask again then). 6. Every hair style and accessory open to every child. 7. Stars: keep the redesign's count now; earn-only ledger in Phase 7. 8. Free: courtyard, A Seat at the Table, basic avatar; Premium: the rest; Family: a profile per child; accessibility on every plan; no price change. 9. React Three Fiber, Drei, Rapier, Meshopt (KTX2 when textures arrive). 10. These docs and the rules in `AGENTS.md`.

## Dashboard entry (agreed with the redesign thread)

After PR #30 merges: a fourth big tile on the simplified dashboard and a full-width card on the regular dashboard (between Continue Learning / My Goals and My places), using the redesign's card and blue button, shown only when the flag is on and the parent allows 3D.

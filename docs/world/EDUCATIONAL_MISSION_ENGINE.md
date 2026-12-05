# Educational mission engine

A mission is a data file of steps, not new code. The same file runs in 3D and as 2D cards in Classic Mode. Built in Phase Two with "A Seat at the Table".

## A mission file holds

Title, learning objective, age band, prerequisites, scene, characters, intro dialogue, ordered steps, hints, completion rule, rewards (existing badge or achievement ids), real-world follow-up challenge, accessibility alternatives, assessment method, parent follow-up. Validated by a Zod schema and versioned (`world_mission_versions`).

## Step types

`talk`, `place`, `collect`, `sort`, `match`, `choose`, `sequence`, `budget`, `shop`, `pause` (no timer), `reflect`. Each has one 3D player and one 2D card player.

## Feedback

A wrong choice gets a kind explanation and another try. No fail screens, lost stars or sad faces aimed at the child. Hints after two tries or on request.

## Trust

The browser sends step answers, never "give me the badge". A database function checks answers against the mission version, records completion once and awards through the existing achievement tables. Practice repeats never pay twice. Each finished step saves a checkpoint, so a refresh or lost Wi-Fi resumes at the last step.

## Dialogue

Only approved, scripted lines, with captions, repeat, adjustable speed and skip. No AI-generated words for children. Phase One's courtyard lines are in `src/world/scenes/courtyard-lines.ts`, marked draft wording.

## How it is built (Phase Two)

- Mission files live in `src/world/missions/<slug>.json`, checked by `schema.ts` (Zod). Phase Two ships the step types `talk`, `choose`, `place`, `sequence` and `pause`; the others arrive with the missions that need them.
- `MissionPlayer.tsx` is the one player for both modes: inside the 3D restaurant it is a bottom sheet over a calm table view, and at `/student/world/cards/<slug>` it is the picture-card version (no WebGL needed).
- The database copy lives in `world_missions` and `world_mission_versions` (migration `20261204003200_world_missions.sql` seeds version 1 from the same JSON; a unit test keeps them identical). `child_mission_step(token, mission, step, answer)` checks the answer with `world_check_step`, only accepts the next step in order, ignores repeats, and records `times_completed` and `first_time` on the last step. `child_world(token)` returns whether the world is open, whether 3D is allowed and each mission's saved step.
- Saves go out one at a time from a queue in the player. If Wi-Fi drops the child keeps playing and the queue tries again on the next step.
- Grown-ups see the progress, the objective, the child's reflection pick and a try-at-home idea at `/parent/children/<id>/world`, and can turn 3D off per child (`world_preferences`). Picture cards stay available when 3D is off.
- Phase Four adds `sort` (tap a card, then its group; answer `{"placements": {item: bin}}`) and `shop` (a pretend basket with a budget in whole cents; answer `{"basket": [item, ...]}`, right when every needed item is in, nothing twice and the total fits). Migration `20261205002000_grocery_store_challenge.sql` teaches `world_check_step` both. A shop step must have at least one need and its needs must fit the budget (the schema refuses the file otherwise).
- Several adventures: `MISSION_ORDER` lists them for Today's Adventures, and `MISSION_DOORS` says which campus building each lives in (`place`, null for the Main Academy) and where the host waits. A Premium adventure shows as locked for free families (`child_world` returns `locked`, `child_mission_step` refuses it). The Grocery Store Challenge (Cameron, Academy Market behind the Money Lab door) is the first Premium one.
- To add a mission: write the JSON, add it to `MISSIONS`, `MISSION_ORDER` and `MISSION_DOORS` in `index.ts`, add a migration that inserts it into `world_missions` and `world_mission_versions`, and add pgTAP and e2e coverage like `25_world_missions.test.sql` and `academy-world.spec.ts`.

## Educational quality

Each mission documents its objective, age group, readiness, curriculum link, activity, assessment, alternatives, real-world use and parent follow-up, and is reviewed by a qualified educator before publication. Gameplay alone never claims mastery of a real-world skill; parent-verified challenges do that.

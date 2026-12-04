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

## Educational quality

Each mission documents its objective, age group, readiness, curriculum link, activity, assessment, alternatives, real-world use and parent follow-up, and is reviewed by a qualified educator before publication. Gameplay alone never claims mastery of a real-world skill; parent-verified challenges do that.

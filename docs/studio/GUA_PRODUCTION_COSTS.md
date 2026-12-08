# Growing Up Academy TV: production costs

**Estimates, not promises.** List prices were read on 2026-12-08 and must be rechecked before each phase. The Studio records real costs in `studio_cost_ledger`.

## Limits

Owner-set limits in `studio_budget_settings` (Cost Management page): per day, week, month, episode and single job, plus an "ask me above" amount. Every job (today: AI Director replies) checks them first and stops when a limit would be passed. Starting limits approved by Jay: $150 a month, $30 a day, $10 per job, ask above $5.

## Prices used for estimates (`src/lib/studio/pricing.ts`)

| Service | Price | Source |
| --- | --- | --- |
| Kling 3.0 Standard / Pro (via Runway API) | $0.09 / $0.12 per second silent, $0.13 / $0.17 with audio | [Runway API pricing](https://docs.dev.runwayml.com/guides/pricing/) |
| Runway Gen-4.5 / Act-Two | $0.12 / $0.05 per second | same |
| Google Veo 3.1 / Fast | $0.20 / $0.10 per second silent, $0.40 / $0.15 with audio | same |
| Seedance 2.5 | $0.30 at 720p, $0.68 at 1080p per second | same |
| ElevenLabs voices | $0.08 per 1,000 characters; music $0.15 per minute; sound effects $0.12 per minute | [ElevenLabs API pricing](https://elevenlabs.io/pricing/api) |
| Claude Opus 5.5 (AI Director) | $4 per million input tokens, $20 per million output tokens | Anthropic |

## Expected costs (from the approved proposal)

- Recommended AI-led hybrid: about $180 to $300 per 5-minute episode, about $42 per finished minute.
- About $460 to $740 a month at two episodes plus ten Shorts.
- Artist-built cinematic Blender characters, if approved later: $2,500 to $8,000 each.

## Saving money

Cheap drafts first, premium engines only on approved shots; cache and reuse approved assets; local Blender rendering on Jay's computer where practical; no cloud GPU without approval.

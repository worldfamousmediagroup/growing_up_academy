# Every Ability

**Growing Up Academy — Every Ability. Different Abilities. Endless Possibilities.**

Every Ability is the inclusive education and adaptive learning part of Growing Up Academy. It is not a separate site or a separate track: it is a layer of settings that changes every program for one child, plus (from Phase Two) a second collection of courses that sit beside the existing programs. The approved proposal is a Claude Doc, "Every Ability — Proposal for Approval" (2026-12-04); all nine recommendations were approved that day.

## Rules that shape everything

- No diagnosis, condition or medical information is asked for or stored. Settings say *how* a child learns, never *why*.
- Every accessibility and comfort setting is free on every plan. Prices are unchanged.
- Settings are per child; support levels are per program. There is no global ability rating.
- Children can always use Take a Break, Sound off and Stop moving, on every screen.
- Learning preferences are visible only to adults in the household (not to support staff), are never used for advertising or pricing, and are never sent to an AI provider.
- Content written by Claude is draft until a named reviewer records educational, accessibility and representation sign-offs.

## Phase One (built)

| Piece | Where |
| --- | --- |
| Learning profile (instructions, reading and seeing, sound, comfort, interaction, home screen, communication) | `learning_profiles`, `src/lib/learning-profile.ts` |
| Five presets named by what they do (Calm and quiet, Big and clear, Read it to me, One step at a time, Tap only, no timers) | `PRESET_INFO` |
| Page attributes the styles respond to (`data-text-size`, `data-spacing`, `data-font`, `data-contrast`, `data-motion`, `data-backgrounds`, `data-targets`, `data-celebrations`, `data-sound`) | `profileAttributes`, `src/app/globals.css` |
| Comfort controls on every student page and an optional break reminder | `src/components/comfort-bar.tsx` |
| Calm Corner (breathing, feeling cards, helpful ideas, optional break timer, back to learning) | `/student/calm` |
| Simple home screen and My goals | `/student` |
| Support levels per program (guided lessons show one step at a time) | `support_levels` |
| Personal goals (with `rank` and `source` for onboarding) | `learning_goals` |
| Lessons one step at a time with Back, Next, Show me again and Read it to me | `src/components/lesson-view.tsx` |
| Simplified and detailed lesson versions, with fallback to the standard one | `lesson_variants`, admin lesson page |
| Review sign-offs (educational, accessibility, representation) | `content_reviews`, admin lesson page |
| Parent settings page | `/parent/children/[id]/learning` |
| Every Ability collection marker and feature flag | `programs.collection`, flag `every_ability` |

## Next phases

Phase Two: My Everyday Life, Social Stars and Understanding My Feelings; visual routines with First–Then boards; social stories; first 30 challenges in a separate Every Ability Handbook; how-it-was-done on approvals. Phase Three: the other seven courses, all 100 challenges, talk boards, goal milestones, printables, inclusive Charm Crew drafts. Phase Four (behind flags): parent-granted professional access. Phase Five: physical products.

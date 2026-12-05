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

## Phase Two (built)

All lesson, story and challenge wording is DRAFT, labeled in the app, until a named reviewer signs off (`content_reviews`).

| Piece | Where |
| --- | --- |
| Three courses in the `every_ability` collection: My Everyday Life, Social Stars, Understanding My Feelings. 2 courses × 3 lessons each, every lesson with a simplified version and one quiz | `supabase/content/my-everyday-life.json`, `social-stars.json`, `understanding-my-feelings.json`, loop in `scripts/build_seed.py` |
| First lesson of each course free on every plan; the rest follow Premium | `lessons.free_preview`, `lesson_blocked_for()`, `child_mark_lesson`, `child_record_activity` |
| Picture steps (visual demonstrations, social stories) | content block `{ "type": "picture", "icon", "text" }`; editor syntax `Picture: 🪥 Brush your teeth` |
| Many-good-answers questions (no single "right" way to act) | quiz type `scenario` (`options[].good`) |
| Social stories (6), library for the child, parent picks for upcoming events | `lessons.kind = 'story'`, `story_picks`, `/student/stories`, admin lesson editor "Kind: Social story" is the story builder |
| Visual routine builder with templates (morning, evening, household), reorder by buttons, optional read-aloud and gentle time guide, printable schedule | `routines`, `/parent/children/[id]/routines`, `src/components/routine-editor.tsx`, `.../[routineId]/print` |
| First–Then boards (exactly two steps; never used to withhold needs) | `routines.kind = 'first_then'` |
| Child ticks steps for the device's own day | `routine_checks`, `child_routines(token, day)`, `child_check_routine_step`, `/student/routines` |
| Every Ability Handbook: Everyday Champion, Social Star, Emotional Explorer badges, 10 challenges each, separate from the 100 Charm School challenges | `supabase/content/every-ability-handbook.json` |
| How a challenge was done (independently, visual, verbal, assistive technology, grown-up help, other). Same badge either way | `achievement_submissions.how_done`, parent approvals page |
| Every Ability Center on campus (courses, routines, stories, Calm Corner) | campus feature `every_ability`, `/student/place/every-ability-center` |
| Dashboard sections `routines` and `stories` a parent can hide | `learning_profiles.hidden_sections` |

Choices to confirm with Jay: Every Ability Handbook challenges are open on every plan (like the Charm School handbook); picture cards use emoji until a licensed symbol set is approved.

## Phase Three, part 1 (built)

| Piece | Where |
| --- | --- |
| Seven more courses, all DRAFT: Focus and Flourish, Confidence Without Limits, My Money Journey (pretend money only), Communication Champions (every way of talking counts), Safe and Strong (children can say no, even to a grown-up), My Sensory Toolkit (no distressing sounds or images, no "superpower" framing), My Path to Independence (supported decisions and assistive tech count as independence). 2 courses × 3 lessons each, simplified version and quiz per lesson, 3 more social stories | `supabase/content/<slug>.json`, EA loop in `scripts/build_seed.py` |
| Every Ability Handbook complete: 10 badges, 100 DRAFT challenges | `supabase/content/every-ability-handbook.json` |
| Growth Journey suggests the new courses from matching goals (apart from the plan) | `catalog.programs` in `supabase/content/growth-journey.json` |
| Safety wording checked by unit tests (pretend money, saying no to adults, no superpower or diagnosis language) | `tests/unit/every-ability-phase-two.test.ts` |

## Phase Three, part 2 (built)

| Piece | Where |
| --- | --- |
| Talk boards: picture grids a grown-up builds (4 starting points: My needs, My feelings, Yes/no/more, What I want to do; up to 24 pictures, 2–6 per row). The child taps pictures into a message strip; the device's own voice reads it. Taps are never saved or sent. Free on every plan | `talk_boards`, `child_talk_boards(token)`, `src/lib/talk-boards.ts`, `/parent/children/[id]/talk-boards`, `/student/talk` |
| Goal milestones: up to 10 small steps per goal; only a grown-up marks a step reached, with optional how-it-was-done. The child sees steps under each goal on My Goals in encouraging words | `goal_milestones`, `child_goal_milestones(token)`, `src/lib/milestones.ts`, Learning settings goals card |
| Printables hub: goal steps chart, picture cards to cut out, every routine and talk board | `/parent/children/[id]/printables` |
| Home section `talk` a grown-up can hide | `learning_profiles.hidden_sections` |

## Next phases

Phase Three, part 3: six DRAFT inclusive Crew characters (Leo, Amara, Kai, Rosa, Noah, Zara) are drawn in `src/components/crew.tsx` (`EA_CREW`) with sheets in `design/documentation/EVERY_ABILITY_CREW.md`; staff preview at `/admin/characters/every-ability`. Jay approved them on 2026-12-05: they are in the characters table, welcome children in the Every Ability Center (one friend per program) and have their own section on the Charm Crew page. Art stays labeled draft until the painted versions. Phase Four (behind flags): parent-granted professional access. Phase Five: physical products.

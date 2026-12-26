# Database schema

Postgres on Supabase. Every table in `public` has row-level security enabled. Migrations are in `supabase/migrations/`, applied in order.

## Security helpers (security definer, fixed `search_path`)

| Function | Returns true when |
| --- | --- |
| `is_household_member(h)` | the signed-in user belongs to household `h` |
| `is_household_owner(h)` | the user is the household's owner |
| `has_active_consent(h)` | the household has an unrevoked consent record |
| `has_staff_role(roles[])` | the user holds one of the roles (or owner) **and** the session is `aal2` |
| `is_staff()` | the user holds any staff role **and** the session is `aal2` |
| `my_staff_roles()` | the user's roles (used to send staff to two-step sign-in) |
| `is_live(status, publish_at)` | content is published, or scheduled and its time has passed |
| `household_plan(h)` / `household_has_entitlement(h, e)` | the plan in force and what it unlocks |
| `resolve_qr(code)` | the destination of a QR code, counting the scan anonymously |
| `log_audit(...)` | writes an audit entry (the only way to write the audit log) |

## Accounts and consent (`…000100`)

- `staff_roles(user_id, role)` with roles owner, content_editor, content_reviewer, support.
- `adult_profiles(user_id, display_name)`.
- `households(id, name, created_by, stripe_customer_id)` and `household_members(household_id, user_id, role)`.
- `consent_records(household_id, given_by, notice_version, method, signer_name, granted_at, revoked_at)`. Only `revoked_at` can be updated; consent text is never edited.
- `divisions(slug, name, tagline, min_age, max_age, theme, is_launched)`.
- `child_profiles(household_id, nickname, birth_year, division_id, avatar, interests, picture_pin_hash)`. Nicknames must match `^[A-Za-z][A-Za-z0-9 ]{1,19}$`. **Inserting a child requires active consent**, enforced by policy.

## Catalog and content (`…000200`)

- `programs` (release_state available, coming_later or hidden; requires_premium), `program_divisions`.
- `courses`, `modules`, `lessons` (body is an ordered JSON array of blocks: paragraph, tip, question; `is_sample`), `learning_paths`, `path_steps`.
- `storybooks`, `storybook_pages` (layered page content), `activities`.
- `characters`, `character_versions` (appearance approval: proposed, approved, retired).
- `media_assets`, `campus_locations` (map position, feature, program).
- `content_versions(entity_type, entity_id, version, snapshot)`: every lesson save stores the previous state for rollback.
- `lesson_progress(child_id, lesson_id, household_id, status)`, with a trigger that keeps the household consistent.
- Content workflow status on content tables: draft, in_review, scheduled, published, archived. The public sees only live content.

## Achievements (`…000300`, `…000500`, `…000700`)

- `achievement_programs`, `badges` (required_count), `achievements` (number, objective, instructions, materials, verification requirements, estimated minutes, recurring and multi-day fields), `levels` (Bronze 30, Silver 60, Gold 100).
- `achievement_adaptations`: a parent's adapted instructions for one child.
- `achievement_submissions(status)`: not_started, in_progress, ready_for_review, more_practice, approved, completed. A trigger requires the reviewer of an approval to be an adult in the same household; every status change is written to `submission_events`.
- `achievement_checkins` for multi-day challenges.
- `badge_awards`, `level_awards`, `certificates`: written only by the `award_on_approval` trigger, never by clients.

## Commerce and operations (`…000400`, `…000500`)

- `plans`, `plan_prices`, `plan_entitlements`; `subscriptions` (written only by the server from Stripe webhooks); `stripe_events` (idempotency, no client access).
- `check_child_limit` trigger: the plan's `max_children` is enforced in the database.
- `qr_links` (permanent codes, editable destination, anonymous scan count).
- `organizations`, `org_members`, `classrooms` (institutions, behind the `institutions` flag).
- `feature_flags`, `audit_log` (append-only), `notification_preferences`, `notifications`, `support_tickets`, `data_requests`.
- `content_translations`, `parent_resources`, `family_events`, `brand_assets`, `media_jobs` (production queue with costs and license notes), `newsletter_signups` (adults only).

## Child sessions and rate limits (`…000800`)

- `child_device_sessions`: one row per device in child mode. Stores only a SHA-256 hash of the random token, the child, the household, who opened it, and when it expires (12 hours) or was ended. No direct inserts: `child_session_open(child)` checks the household and consent and returns the token.
- The token's only powers are these functions: `child_me`, `child_progress`, `child_mark_lesson` (live lessons only; premium only with the entitlement), `child_submissions`, `child_start_achievement`, `child_send_for_review`, `child_trophies`, `child_session_close`. Each resolves the token through `child_session_child`, which is not callable from outside and refuses ended or expired sessions, or households whose consent was revoked.
- `rate_limit_hits` and `rate_limit_take(bucket, max, window)`: fixed-window counters, service role only. Keys are hashes made on the server.

## Reading and quizzes (`…000900`)

- `activities.storybook_id` (book quizzes) and `is_sample` on activities and achievements.
- `storybook_progress` (page, total, finished) and `activity_results` (attempts, solved, first try): parents read them; written only through `child_save_reading` and `child_record_activity`, read by the child through `child_reading` and `child_activity_results`.
- Story pages live in `storybook_pages.content` (scene, cast, narration, dialogue lines, tip, decision, challenge link), validated by `src/lib/storybook.ts`. The source for Book One is `supabase/content/the-first-class.json`, loaded by `scripts/build_seed.py`.

## Digital Library (`20261226000100`)

- A storybook keeps one row, address and QR code. `storybook_pages.edition` and `activities.edition` hold its versions, and `storybook_editions` says who may read each one (`free`, `premium`, `family`), how many pages others can preview, who approved it and when it opens. The live edition is the highest one whose `publish_at` has passed, otherwise edition 1, so a scheduled book needs no timer.
- Pages are no longer readable straight from the table. `read_storybook(slug, token)` returns only the pages the reader's plan allows; `library_books` and `child_library` list books without their words.
- Pictures, narration, PDF and EPUB are in the private storage bucket `books` at `<slug>/<edition>/<name>`. `/book-files/...` asks `storybook_file_allowed` before it sends one.
- Staff functions (role plus two-step sign-in): `storybook_import`, `storybook_missing_files`, `storybook_publish`, `storybook_unpublish`, `storybook_set_access`, `storybook_stats`.
- Reading an illustrated edition to its last page and trying all its activities issues a certificate of kind `book`.
- Source: `design/books/<slug>/` built by `scripts/books/build_book_package.py` into `supabase/content/books/<slug>.json`, which the local seed loads as a private draft.

## Certificates and graduation (`…001000`)

- `issue_certificate` trigger on `badge_awards` and `level_awards`: one certificate per badge and level, with a serial number; reaching Gold also issues the `academy` diploma.
- `child_certificates(token)` and `child_graduation(token)` for the child's trophy room and Graduation Auditorium.

## Money Masters (`…001100`)

- Badges and levels are now counted per achievement program, so Money Masters challenges never move a child toward the Charm School levels; `child_graduation` counts only the Charm School handbook.
- `child_start_achievement` and `child_record_activity` refuse premium-program content the family does not have (`program_blocked_for`).
- `money_sim`: one row per child with the Money Lab simulator's pretend jars (`day`, `unsorted`, `spend`, `save`, `share`, `earned`, `given`, `goal`, `owned`, `done_today`), all with bounds checks. Parents can read their own children's rows; nobody writes it directly. `child_money_state(token)` and `child_money_save(token, state)`; a save that is out of shape or bounds changes nothing.

## Every Ability foundation (`…001300`)

- `learning_profiles`: one row per child with display, sound, comfort, interaction, home-screen and communication preferences. No diagnosis or medical field by design. Household adults only (support staff cannot read it).
- `support_levels(child, program, level)`: guided, supported or independent per program. `learning_goals`: parent or onboarding goals with `rank`, `source`, `status`, at most 20 active per child.
- `lesson_variants(lesson, level)`: simplified and detailed versions, published like lessons.
- `content_reviews`: educational, accessibility and representation sign-offs, insert-only, reviewers only.
- `programs.collection` (`core` or `every_ability`) and the `every_ability` feature flag.
- `child_learning_profile(token)`: the child device's own settings, support levels and active goals.

## Every Ability, Phase Two (`…002400`)

- `lessons.free_preview`: open on every plan. `lesson_blocked_for(lesson, household)` is the premium check used by `child_mark_lesson` and `child_record_activity`.
- `achievement_submissions.how_done text[]`: how a challenge was done; never changes the badge.
- `routines`: picture routines and First–Then boards per child (1 to 12 steps; First–Then exactly 2; at most 20 per child). `routine_checks(routine, day, step)`: ticks per day. `story_picks(child, lesson, note)`: stories a grown-up picked. All three household adults only.
- `child_routines(token, day)`, `child_check_routine_step(token, routine, day, step, done)` (day within one day of now), `child_story_picks(token)`.
- Campus feature `every_ability`; dashboard sections `routines` and `stories`.

## Every Ability, Phase Three part 2 (`…20261205000300`)

- `talk_boards`: picture boards per child (1 to 24 cells, 2 to 6 columns, at most 12 per child), household adults only. `child_talk_boards(token)` reads the active ones. What a child taps is never stored.
- `goal_milestones`: up to 10 small steps per `learning_goals` row, same child enforced; `reached_at` and `how_done` set only by household adults. `child_goal_milestones(token)` reads steps of active goals and goals reached in the last 30 days.
- Dashboard section `talk`.

## Policy summary

| Data | Who can read | Who can write |
| --- | --- | --- |
| Household, children, progress, submissions, awards | adults in the household; support staff can read some for help | adults in the household (awards: database only) |
| Consent | household adults, support | household adults insert; owner revokes |
| Published catalog | everyone | content staff with two-step sign-in |
| Drafts and versions | content staff | content staff |
| Plans, flags | everyone (active ones) | owner |
| Subscriptions | household adults, support | server only |
| Audit log | owner | `log_audit()` only |
| Support tickets | support staff | anyone can create an open ticket |
| Child sessions | household adults | `child_session_open` only; household adults can end them |
| Rate-limit counters | nobody | `rate_limit_take` (service role) |

Tested in `supabase/tests/database/` (see TESTING_GUIDE).

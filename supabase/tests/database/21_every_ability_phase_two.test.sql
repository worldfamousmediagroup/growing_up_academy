-- Every Ability, Phase Two: routines and story picks are private to the
-- household, the child device ticks only its own routines, the first lesson of
-- each course is free, and how a challenge was done is recorded but never
-- changes the badge.
begin;
create extension if not exists pgtap with schema extensions;
select plan(26);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1', 'parent.p2a@example.test', '{"display_name":"Parent A"}', 'authenticated', 'authenticated'),
  ('e2e2e2e2-e2e2-e2e2-e2e2-e2e2e2e2e2e2', 'parent.p2b@example.test', '{"display_name":"Parent B"}', 'authenticated', 'authenticated'),
  ('e3e3e3e3-e3e3-e3e3-e3e3-e3e3e3e3e3e3', 'support.p2@example.test', '{"display_name":"Support"}', 'authenticated', 'authenticated');
insert into public.staff_roles (user_id, role) values ('e3e3e3e3-e3e3-e3e3-e3e3-e3e3e3e3e3e3', 'support');

create temporary table t as
select (select id from public.households where created_by = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1') as house1,
       (select id from public.households where created_by = 'e2e2e2e2-e2e2-e2e2-e2e2-e2e2e2e2e2e2') as house2,
       (select id from public.divisions where slug = 'junior') as junior,
       (select l.id from public.lessons l join public.courses c on c.id = l.course_id where c.slug = 'taking-care-of-me' and l.free_preview) as free_lesson,
       (select l.id from public.lessons l join public.courses c on c.id = l.course_id where c.slug = 'taking-care-of-me' and not l.free_preview order by l.sort_order limit 1) as paid_lesson,
       (select a.id from public.activities a join public.lessons l on l.id = a.lesson_id join public.courses c on c.id = l.course_id where c.slug = 'taking-care-of-me' and l.free_preview and a.sort_order = 1) as free_activity,
       (select a.id from public.activities a join public.lessons l on l.id = a.lesson_id join public.courses c on c.id = l.course_id where c.slug = 'taking-care-of-me' and not l.free_preview and a.sort_order = 1 limit 1) as paid_activity,
       (select l.id from public.lessons l where l.slug = 'visiting-the-dentist') as story;
grant select on t to anon, authenticated;

insert into public.consent_records (household_id, given_by, notice_version, method, signer_name)
select house1, 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1'::uuid, 'test', 'email_plus'::public.consent_method, 'Parent A' from t
union all
select house2, 'e2e2e2e2-e2e2-e2e2-e2e2-e2e2e2e2e2e2'::uuid, 'test', 'email_plus'::public.consent_method, 'Parent B' from t;
insert into public.child_profiles (household_id, nickname, birth_year, division_id)
select house1, 'Cleo', 2017, junior from t union all select house2, 'Dev', 2016, junior from t;
create temporary table kid as select id, household_id, nickname from public.child_profiles where nickname in ('Cleo', 'Dev');
grant select on kid to anon, authenticated;

-- The seeded catalog.
select is((select count(*)::int from public.programs where collection = 'every_ability'), 10, 'all ten Every Ability courses are seeded');
select is((select count(*)::int from public.lessons l join public.courses c on c.id = l.course_id join public.programs p on p.id = c.program_id
           where p.collection = 'every_ability' and l.free_preview), 20, 'the first lesson of each of the twenty courses is free');
select is((select count(*)::int from public.achievements a join public.badges b on b.id = a.badge_id join public.achievement_programs ap on ap.id = b.achievement_program_id
           where ap.slug = 'every-ability-handbook'), 100, 'the Every Ability Handbook has all 100 challenges');
select is((select count(*)::int from public.achievements a join public.badges b on b.id = a.badge_id join public.achievement_programs ap on ap.id = b.achievement_program_id
           where ap.slug = 'charm-school-handbook'), 100, 'the original 100 Charm School challenges are untouched');
select is((select count(*)::int from public.lesson_variants v join public.lessons l on l.id = v.lesson_id join public.courses c on c.id = l.course_id
           join public.programs p on p.id = c.program_id where p.collection = 'every_ability' and v.level = 'simplified'), 60, 'every Every Ability lesson has a simplified version');

create temporary table tok (who text, token text);
grant select, insert on tok to anon, authenticated;
set local role authenticated;
set local request.jwt.claims = '{"sub":"e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1","role":"authenticated"}';

select lives_ok($$ insert into public.routines (household_id, child_id, kind, title, steps)
  select household_id, id, 'routine', 'Morning', '[{"icon":"⏰","label":"Wake up"},{"icon":"🪥","label":"Brush teeth"}]' from kid where nickname = 'Cleo' $$,
  'a parent builds a routine');
select throws_ok($$ insert into public.routines (household_id, child_id, kind, title, steps)
  select household_id, id, 'first_then', 'Bad board', '[{"icon":"🪥","label":"Brush"}]' from kid where nickname = 'Cleo' $$,
  '23514', null, 'a First–Then board needs exactly two steps');
select throws_ok($$ insert into public.routines (household_id, child_id, kind, title, steps)
  select household_id, id, 'routine', 'Too long', (select jsonb_agg(jsonb_build_object('icon','⭐','label','Step ' || n)) from generate_series(1, 13) n) from kid where nickname = 'Cleo' $$,
  '23514', null, 'a routine has at most 12 steps');
select lives_ok($$ insert into public.story_picks (child_id, household_id, lesson_id, note)
  select id, household_id, (select story from t), 'Friday' from kid where nickname = 'Cleo' $$,
  'a parent picks a social story');
insert into tok select 'cleo', public.child_session_open((select id from kid where nickname = 'Cleo'));

-- Another family and support staff see nothing.
set local request.jwt.claims = '{"sub":"e2e2e2e2-e2e2-e2e2-e2e2-e2e2e2e2e2e2","role":"authenticated"}';
select is((select count(*)::int from public.routines), 0, 'another family cannot read the routines');
select is((select count(*)::int from public.story_picks), 0, 'another family cannot read story picks');
select throws_ok($$ insert into public.routines (household_id, child_id, title, steps)
  select household_id, id, 'Sneaky', '[{"icon":"⭐","label":"x"}]' from kid where nickname = 'Cleo' $$,
  '42501', null, 'another family cannot add a routine for that child');
insert into tok select 'dev', public.child_session_open((select id from kid where nickname = 'Dev'));
set local request.jwt.claims = '{"sub":"e3e3e3e3-e3e3-e3e3-e3e3-e3e3e3e3e3e3","role":"authenticated"}';
select is((select count(*)::int from public.routines), 0, 'support staff cannot read routines');

-- The child device: reads and ticks only its own routines, for today.
reset role;
set local role anon;
select is(jsonb_array_length(public.child_routines((select token from tok where who = 'cleo'), current_date)), 1, 'the child sees their routine');
select is(jsonb_array_length(public.child_routines((select token from tok where who = 'dev'), current_date)), 0, 'another child sees none of it');
select ok(public.child_check_routine_step((select token from tok where who = 'cleo'),
  (select (r ->> 'id')::uuid from jsonb_array_elements(public.child_routines((select token from tok where who = 'cleo'), current_date)) r), current_date, 1, true),
  'the child ticks a step');
select is(public.child_routines((select token from tok where who = 'cleo'), current_date) -> 0 -> 'done', '[1]'::jsonb, 'the tick is saved for today');
select ok(not public.child_check_routine_step((select token from tok where who = 'cleo'),
  (select (r ->> 'id')::uuid from jsonb_array_elements(public.child_routines((select token from tok where who = 'cleo'), current_date)) r), current_date, 5, true),
  'a step that does not exist cannot be ticked');
select ok(not public.child_check_routine_step((select token from tok where who = 'cleo'),
  (select (r ->> 'id')::uuid from jsonb_array_elements(public.child_routines((select token from tok where who = 'cleo'), current_date)) r), current_date - 5, 0, true),
  'old days cannot be changed');
select ok(not public.child_check_routine_step((select token from tok where who = 'dev'),
  (select id from public.routines limit 1), current_date, 0, true),
  'another child cannot tick it');
select is(public.child_story_picks((select token from tok where who = 'cleo')) -> 0 ->> 'note', 'Friday', 'the child sees the picked story');

-- Free first lessons on the free plan; the rest stay premium.
select ok(public.child_mark_lesson((select token from tok where who = 'cleo'), (select free_lesson from t), false), 'the free first lesson opens on the free plan');
select ok(not public.child_mark_lesson((select token from tok where who = 'cleo'), (select paid_lesson from t), false), 'the next lesson needs Premium');
select ok(public.child_record_activity((select token from tok where who = 'cleo'), (select free_activity from t), true), 'the free lesson''s quiz saves');
select ok(not public.child_record_activity((select token from tok where who = 'cleo'), (select paid_activity from t), true), 'a premium lesson''s quiz does not');

-- How it was done: only known values.
reset role;
select throws_ok($$ insert into public.achievement_submissions (household_id, child_id, achievement_id, how_done)
  select household_id, id, (select id from public.achievements limit 1), '{magic}' from kid where nickname = 'Cleo' $$,
  '23514', null, 'unknown ways of doing a challenge are refused');

select * from finish();
rollback;

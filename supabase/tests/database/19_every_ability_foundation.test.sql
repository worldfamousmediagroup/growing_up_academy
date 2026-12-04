-- Every Ability, Phase One: learning profiles, support levels and goals are
-- private to the household; the child device reads only its own; no diagnosis
-- field exists; variants and reviews follow the content rules.
begin;
create extension if not exists pgtap with schema extensions;
select plan(27);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('d1d1d1d1-d1d1-d1d1-d1d1-d1d1d1d1d1d1', 'parent.ea1@example.test', '{"display_name":"Parent One"}', 'authenticated', 'authenticated'),
  ('d2d2d2d2-d2d2-d2d2-d2d2-d2d2d2d2d2d2', 'parent.ea2@example.test', '{"display_name":"Parent Two"}', 'authenticated', 'authenticated'),
  ('d3d3d3d3-d3d3-d3d3-d3d3-d3d3d3d3d3d3', 'support.ea@example.test', '{"display_name":"Support"}', 'authenticated', 'authenticated'),
  ('d4d4d4d4-d4d4-d4d4-d4d4-d4d4d4d4d4d4', 'reviewer.ea@example.test', '{"display_name":"Reviewer"}', 'authenticated', 'authenticated');
insert into public.staff_roles (user_id, role) values
  ('d3d3d3d3-d3d3-d3d3-d3d3-d3d3d3d3d3d3', 'support'),
  ('d4d4d4d4-d4d4-d4d4-d4d4-d4d4d4d4d4d4', 'content_reviewer');

create temporary table t as
select (select id from public.households where created_by = 'd1d1d1d1-d1d1-d1d1-d1d1-d1d1d1d1d1d1') as house1,
       (select id from public.households where created_by = 'd2d2d2d2-d2d2-d2d2-d2d2-d2d2d2d2d2d2') as house2,
       (select id from public.divisions where slug = 'junior') as junior,
       (select id from public.programs where slug = 'charm-school') as charm,
       (select id from public.lessons where slug = 'hello-and-welcome') as lesson;
grant select on t to anon, authenticated;

insert into public.consent_records (household_id, given_by, notice_version, method, signer_name)
select house1, 'd1d1d1d1-d1d1-d1d1-d1d1-d1d1d1d1d1d1'::uuid, 'test', 'email_plus'::public.consent_method, 'Parent One' from t
union all
select house2, 'd2d2d2d2-d2d2-d2d2-d2d2-d2d2d2d2d2d2'::uuid, 'test', 'email_plus'::public.consent_method, 'Parent Two' from t;
insert into public.child_profiles (household_id, nickname, birth_year, division_id)
select house1, 'Ada', 2017, junior from t union all select house2, 'Ben', 2016, junior from t;

-- Design rule: there is no diagnosis or medical field.
select hasnt_column('public', 'learning_profiles', 'diagnosis', 'no diagnosis column');
select hasnt_column('public', 'learning_profiles', 'condition', 'no condition column');
select is((select collection from public.programs where slug = 'charm-school'), 'core', 'existing programs stay in the core collection');
create temporary table kid as select id, household_id from public.child_profiles where nickname = 'Ada';
grant select on kid to anon, authenticated;

create temporary table tok (who text, token text);
grant select, insert on tok to anon, authenticated;
set local role authenticated;
set local request.jwt.claims = '{"sub":"d1d1d1d1-d1d1-d1d1-d1d1-d1d1d1d1d1d1","role":"authenticated"}';

select lives_ok($$ insert into public.learning_profiles (child_id, household_id, text_size, reduced_motion, communication)
  select c.id, c.household_id, 'larger', true, '{picture,touch}' from public.child_profiles c where c.nickname = 'Ada' $$,
  'a parent saves a learning profile');
select throws_ok($$ insert into public.learning_profiles (child_id, household_id, text_size)
  select c.id, c.household_id, 'gigantic' from public.child_profiles c where c.nickname = 'Ada' $$,
  '23514', null, 'unknown text sizes are refused');
select throws_ok($$ update public.learning_profiles set communication = '{telepathy}' $$,
  '23514', null, 'unknown communication methods are refused');
select lives_ok($$ insert into public.support_levels (child_id, household_id, program_id, level)
  select c.id, c.household_id, (select charm from t), 'guided' from public.child_profiles c where c.nickname = 'Ada' $$,
  'a parent sets a support level for one program');
select throws_ok($$ insert into public.support_levels (child_id, household_id, program_id, level)
  select c.id, c.household_id, (select id from public.programs where slug = 'money-masters'), 'genius' from public.child_profiles c where c.nickname = 'Ada' $$,
  '23514', null, 'support levels are only guided, supported or independent');
select lives_ok($$ insert into public.learning_goals (child_id, household_id, title, rank, source)
  select c.id, c.household_id, 'Ask for a break when I need one', 1, 'onboarding' from public.child_profiles c where c.nickname = 'Ada' $$,
  'a parent adds a goal');
select throws_ok($$ insert into public.learning_goals (child_id, household_id, title)
  select c.id, c.household_id, 'x' from public.child_profiles c where c.nickname = 'Ada' $$,
  '23514', null, 'a goal needs a real title');
select throws_ok($$ insert into public.learning_goals (child_id, household_id, title)
  select c.id, c.household_id, 'Goal ' || n from public.child_profiles c, generate_series(1, 20) n where c.nickname = 'Ada' $$,
  'P0001', 'too many active goals', 'no more than 20 active goals per child');
insert into tok select 'ada', public.child_session_open((select id from public.child_profiles where nickname = 'Ada'));

-- Another family sees and changes nothing.
set local request.jwt.claims = '{"sub":"d2d2d2d2-d2d2-d2d2-d2d2-d2d2d2d2d2d2","role":"authenticated"}';
select is((select count(*)::int from public.learning_profiles), 0, 'another family cannot read the profile');
select is((select count(*)::int from public.learning_goals), 0, 'another family cannot read the goals');
select throws_ok($$ insert into public.learning_goals (child_id, household_id, title) select id, household_id, 'Sneaky goal' from kid $$,
  '42501', null, 'another family cannot write a goal for that child');
select throws_ok($$ insert into public.learning_profiles (child_id, household_id)
  select (select id from kid), (select house2 from t) $$,
  null, null, 'a profile cannot point a child at the wrong household');
update public.learning_profiles set text_size = 'standard';
insert into tok select 'ben', public.child_session_open((select id from public.child_profiles where nickname = 'Ben'));

-- Support staff cannot read learning preferences, even with two-step sign-in.
set local request.jwt.claims = '{"sub":"d3d3d3d3-d3d3-d3d3-d3d3-d3d3d3d3d3d3","role":"authenticated","aal":"aal2"}';
select is((select count(*)::int from public.learning_profiles), 0, 'support staff cannot read learning profiles');

-- The child's device reads only its own settings, through its token.
reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select is((select count(*)::int from public.learning_profiles), 0, 'nobody reads profiles without signing in');
select is(public.child_learning_profile((select token from tok where who = 'ada')) -> 'profile' ->> 'text_size', 'larger', 'the child device reads its text size (another family''s update changed nothing)');
select is(public.child_learning_profile((select token from tok where who = 'ada')) -> 'support' ->> 'charm-school', 'guided', 'and its support levels');
select is(jsonb_array_length(public.child_learning_profile((select token from tok where who = 'ada')) -> 'goals'), 1, 'and its active goals');
select ok(public.child_learning_profile((select token from tok where who = 'ada')) -> 'profile' -> 'household_id' is null, 'the household id is not sent to the device');
select is(public.child_learning_profile((select token from tok where who = 'ben')) -> 'profile', 'null'::jsonb, 'a child with no profile gets the defaults');
select is(public.child_learning_profile(repeat('0', 64)), null, 'an unknown token reads nothing');

-- Lesson variants follow the publishing rules.
reset role;
insert into public.lesson_variants (lesson_id, level, body, status)
select lesson, 'simplified', '[{"type":"paragraph","text":"Say hello."}]', 'draft' from t;
set local role anon;
select is((select count(*)::int from public.lesson_variants where lesson_id = (select lesson from t)), 0, 'draft variants are hidden from families');
reset role;
update public.lesson_variants set status = 'published';
set local role anon;
select is((select count(*)::int from public.lesson_variants where lesson_id = (select lesson from t)), 1, 'published variants are visible');

-- Review sign-offs: only reviewers record them; families never see them.
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"d1d1d1d1-d1d1-d1d1-d1d1-d1d1d1d1d1d1","role":"authenticated"}';
select throws_ok($$ insert into public.content_reviews (entity_type, entity_id, review_kind, outcome, reviewer_name)
  select 'lesson', lesson, 'educational', 'approved', 'Not a reviewer' from t $$,
  '42501', null, 'a parent cannot record a review');
set local request.jwt.claims = '{"sub":"d4d4d4d4-d4d4-d4d4-d4d4-d4d4d4d4d4d4","role":"authenticated","aal":"aal2"}';
select lives_ok($$ insert into public.content_reviews (entity_type, entity_id, review_kind, outcome, reviewer_name)
  select 'lesson', lesson, 'accessibility', 'approved', 'A. Reviewer' from t $$,
  'a reviewer records a sign-off');

select * from finish();
rollback;

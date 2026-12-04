-- My Growth Journey: the questionnaire is readable by signed-in adults, answers
-- and plans stay inside one family, consent is required, plans start as drafts
-- and are approved (and audit-logged) only through approve_learning_plan().
begin;
create extension if not exists pgtap with schema extensions;
select plan(22);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a1111111-1111-1111-1111-111111111111', 'gj.a@example.test', '{"display_name":"A"}', 'authenticated', 'authenticated'),
  ('b2222222-2222-2222-2222-222222222222', 'gj.b@example.test', '{"display_name":"B"}', 'authenticated', 'authenticated'),
  ('c3333333-3333-3333-3333-333333333333', 'gj.c@example.test', '{"display_name":"C"}', 'authenticated', 'authenticated');

create temporary table ids as select
  (select id from public.households where created_by = 'a1111111-1111-1111-1111-111111111111') as house_a,
  (select id from public.households where created_by = 'b2222222-2222-2222-2222-222222222222') as house_b,
  (select id from public.households where created_by = 'c3333333-3333-3333-3333-333333333333') as house_c,
  (select id from public.onboarding_versions where status = 'published') as v1,
  (select id from public.divisions where slug = 'junior') as junior;
insert into public.consent_records (household_id, given_by, notice_version, method, signer_name)
  select house_a, 'a1111111-1111-1111-1111-111111111111'::uuid, 'test', 'email_plus'::public.consent_method, 'Parent A' from ids union all
  select house_b, 'b2222222-2222-2222-2222-222222222222'::uuid, 'test', 'email_plus', 'Parent B' from ids;
-- Family A is on the Family plan (up to five children).
insert into public.subscriptions (household_id, plan_id, status)
  select house_a, (select id from public.plans where slug = 'family'), 'active' from ids;
insert into public.child_profiles (household_id, nickname, birth_year, division_id)
  select house_a, 'Maya', 2017, junior from ids union all
  select house_a, 'Leo', 2015, junior from ids union all
  select house_b, 'Sam', 2016, junior from ids;
alter table ids add column maya uuid, add column leo uuid, add column sam uuid;
update ids set maya = (select id from public.child_profiles c where nickname = 'Maya' and c.household_id = ids.house_a),
               leo = (select id from public.child_profiles c where nickname = 'Leo' and c.household_id = ids.house_a),
               sam = (select id from public.child_profiles c where nickname = 'Sam' and c.household_id = ids.house_b);
grant select on ids to authenticated, anon;

select is((select count(*)::int from public.assessment_categories where version_id = (select v1 from ids)), 14, 'version 1 has categories A to N');
select ok((select count(*) from public.assessment_questions where kind = 'skill' and version_id = (select v1 from ids)) > 100, 'version 1 has over 100 skill questions');
select is((select weight_priorities + weight_practice + weight_readiness + weight_interests + weight_engagement from public.recommendation_rules where version_id = (select v1 from ids)), 100, 'weights add up to 100');
select throws_ok($$ update public.recommendation_rules set weight_priorities = 90 $$, '23514', null, 'weights that do not add up to 100 are refused');

-- --------------------------------------------------------------- anonymous
set local role anon;
select throws_ok($$ select count(*) from public.assessment_questions $$, '42501', null, 'visitors who are not signed in cannot read the questionnaire');

-- --------------------------------------------------------------- Parent A
set local role authenticated;
set local request.jwt.claims = '{"sub":"a1111111-1111-1111-1111-111111111111","role":"authenticated"}';

select ok((select count(*) from public.assessment_questions) > 100, 'a parent can read the published questionnaire');
select lives_ok($$ insert into public.onboarding_sessions (household_id, child_id, version_id) select house_a, maya, v1 from ids $$, 'parent A starts onboarding for Maya');
select throws_ok($$ insert into public.onboarding_sessions (household_id, child_id, version_id) select house_a, maya, v1 from ids $$, '23505', null, 'only one unfinished onboarding per child');
select throws_ok($$ insert into public.onboarding_sessions (household_id, child_id, version_id) select house_a, sam, v1 from ids $$, '23503', null, 'a session cannot point at a child from another family');
select lives_ok($$ insert into public.assessment_responses (session_id, household_id, child_id, question_key, value)
  select s.id, house_a, maya, 'shares', '"learning"' from ids, public.onboarding_sessions s where s.child_id = maya $$, 'parent A saves an answer');
select lives_ok($$ insert into public.onboarding_sessions (household_id, child_id, version_id) select house_a, leo, v1 from ids $$, 'parent A starts a separate onboarding for Leo');
select throws_ok($$ insert into public.assessment_responses (session_id, household_id, child_id, question_key, value)
  select s.id, house_a, leo, 'shares', '"confident"' from ids, public.onboarding_sessions s where s.child_id = maya $$, '42501', null, 'an answer cannot be filed under a sibling''s session');
select lives_ok($$ insert into public.learning_plans (household_id, child_id) select house_a, maya from ids $$, 'parent A saves a draft plan');
select throws_ok($$ insert into public.learning_plans (household_id, child_id, status, approved_at) select house_a, maya, 'approved', now() from ids $$, '42501', null, 'a plan cannot be created already approved');
select lives_ok($$ insert into public.learning_plan_items (plan_id, household_id, kind, item_key, title, horizon, reason)
  select p.id, house_a, 'storybook', 'a-heart-of-gold', 'A Heart of Gold', 7, 'Practices sharing.' from ids, public.learning_plans p where p.household_id = ids.house_a $$, 'parent A adds a plan item');
select ok(public.approve_learning_plan((select id from public.learning_plans p, ids where p.household_id = ids.house_a)), 'parent A approves the plan');
reset role;
select is((select count(*)::int from public.audit_log where action = 'learning_plan.approve' and target_id = (select id::text from public.learning_plans p, ids where p.household_id = ids.house_a)), 1, 'approval is written to the audit log');
set local role authenticated;

-- --------------------------------------------------------------- Parent B
set local request.jwt.claims = '{"sub":"b2222222-2222-2222-2222-222222222222","role":"authenticated"}';
select is((select count(*)::int from public.assessment_responses), 0, 'parent B cannot see family A''s answers');
select is((select count(*)::int from public.learning_plans), 0, 'parent B cannot see family A''s plans');
select throws_ok($$ select public.approve_learning_plan((select id from public.learning_plans limit 1)) $$, '42501', null, 'parent B cannot approve family A''s plan');
select throws_ok($$ insert into public.learning_plan_items (plan_id, household_id, kind, item_key, title, horizon, reason)
  select (select id from public.learning_plans limit 1), house_b, 'lesson', 'x', 'x', 7, 'x' from ids $$, '42501', null, 'parent B cannot add items to family A''s plan');

-- ----------------------------------------------- Parent C, no consent yet
set local request.jwt.claims = '{"sub":"c3333333-3333-3333-3333-333333333333","role":"authenticated"}';
select throws_ok($$ insert into public.child_journey_profiles (child_id, household_id) select maya, house_c from ids $$, '42501', null, 'no journey data without parental consent');

select * from finish();
rollback;

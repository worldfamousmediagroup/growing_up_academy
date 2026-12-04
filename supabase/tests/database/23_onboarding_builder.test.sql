-- Onboarding builder: editors copy a version into a draft and change only
-- drafts; a reviewer publishes, which archives the old live version; parents
-- cannot do any of it; stats are totals only.
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('e1111111-0000-0000-0000-000000000001', 'ob.editor@example.test', '{"display_name":"Editor"}', 'authenticated', 'authenticated'),
  ('e1111111-0000-0000-0000-000000000002', 'ob.reviewer@example.test', '{"display_name":"Reviewer"}', 'authenticated', 'authenticated'),
  ('e1111111-0000-0000-0000-000000000003', 'ob.parent@example.test', '{"display_name":"Parent"}', 'authenticated', 'authenticated');
insert into public.staff_roles (user_id, role) values
  ('e1111111-0000-0000-0000-000000000001', 'content_editor'),
  ('e1111111-0000-0000-0000-000000000002', 'content_reviewer');
create temporary table t (live uuid, draft uuid);
insert into t (live) select id from public.onboarding_versions where status = 'published';
grant select, update on t to authenticated;

set local role authenticated;
-- ---------------------------------------------------------------- editor
set local request.jwt.claims = '{"sub":"e1111111-0000-0000-0000-000000000001","role":"authenticated","aal":"aal2"}';
select throws_ok($$ update public.assessment_questions set prompt = 'Changed' where version_id = (select live from t) and key = 'goals' $$,
  '42501', null, 'the live version cannot be edited');
update t set draft = public.onboarding_copy_version((select live from t), 'Version 2 draft');
select is((select status::text from public.onboarding_versions where id = (select draft from t)), 'draft', 'an editor makes a new draft');
select is((select count(*) from public.assessment_questions where version_id = (select draft from t)),
          (select count(*) from public.assessment_questions where version_id = (select live from t)), 'the draft has every question');
select ok((select count(*) from public.assessment_questions q join public.assessment_categories c on c.id = q.category_id
           where q.version_id = (select draft from t) and c.version_id <> (select draft from t)) = 0, 'copied questions point at the draft''s own categories');
select lives_ok($$ update public.assessment_questions set prompt = 'What matters most right now?' where version_id = (select draft from t) and key = 'goals' $$,
  'the draft can be edited');
select lives_ok($$ update public.recommendation_rules set weight_priorities = 45, weight_practice = 20 where version_id = (select draft from t) $$,
  'draft weights can be changed');
select throws_ok($$ select public.onboarding_set_status((select draft from t), 'published') $$, '42501', null, 'an editor cannot publish');
select ok(public.onboarding_set_status((select draft from t), 'in_review'), 'an editor sends the draft for review');
select throws_ok($$ update public.assessment_questions set prompt = 'Again' where version_id = (select draft from t) and key = 'goals' $$,
  '42501', null, 'a version in review cannot be edited');

-- ---------------------------------------------------------------- reviewer
set local request.jwt.claims = '{"sub":"e1111111-0000-0000-0000-000000000002","role":"authenticated","aal":"aal2"}';
select ok(public.onboarding_set_status((select draft from t), 'published'), 'a reviewer publishes');
select is((select string_agg(status::text, ',' order by version) from public.onboarding_versions where id in ((select live from t), (select draft from t))),
  'archived,published', 'the old version is archived and the new one is live');
select ok((public.onboarding_stats() -> 'versions') is not null, 'staff see completion totals');

-- ---------------------------------------------------------------- parent
set local request.jwt.claims = '{"sub":"e1111111-0000-0000-0000-000000000003","role":"authenticated"}';
select throws_ok($$ select public.onboarding_copy_version((select draft from t), 'Mine') $$, '42501', null, 'a parent cannot make a draft');

select * from finish();
rollback;

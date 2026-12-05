-- "How did it feel?" taps: only from the child's own session, only for a
-- finished lesson, readable by household adults only.
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('d1111111-0000-0000-0000-000000000001', 'lf.parent@example.test', '{"display_name":"P"}', 'authenticated', 'authenticated'),
  ('d1111111-0000-0000-0000-000000000002', 'lf.other@example.test', '{"display_name":"O"}', 'authenticated', 'authenticated');
create temporary table t as select
  (select id from public.households where created_by = 'd1111111-0000-0000-0000-000000000001') as house,
  (select id from public.divisions where slug = 'junior') as junior,
  (select id from public.lessons where slug = 'hello-and-welcome') as done_lesson,
  (select id from public.lessons where slug = 'the-magic-words') as open_lesson;
insert into public.consent_records (household_id, given_by, notice_version, method, signer_name)
  select house, 'd1111111-0000-0000-0000-000000000001'::uuid, 'test', 'email_plus'::public.consent_method, 'Parent P' from t;
insert into public.child_profiles (household_id, nickname, birth_year, division_id) select house, 'Rio', 2017, junior from t;
alter table t add column kid uuid, add column token text;
update t set kid = (select id from public.child_profiles where nickname = 'Rio' and household_id = t.house);
insert into public.lesson_progress (child_id, lesson_id, household_id, status, completed_at) select kid, done_lesson, house, 'completed', now() from t;
set local request.jwt.claims = '{"sub":"d1111111-0000-0000-0000-000000000001","role":"authenticated"}';
update t set token = public.child_session_open(kid);
grant select on t to anon, authenticated;

set local role anon;
select ok(public.child_lesson_feeling((select token from t), (select done_lesson from t), 'too_hard'), 'a child rates a finished lesson');
select ok(not public.child_lesson_feeling((select token from t), (select open_lesson from t), 'too_hard'), 'not a lesson they have not finished');
select ok(not public.child_lesson_feeling('0000', (select done_lesson from t), 'too_hard'), 'not without a valid child session');

set local role authenticated;
set local request.jwt.claims = '{"sub":"d1111111-0000-0000-0000-000000000001","role":"authenticated"}';
select is((select feeling from public.lesson_feelings), 'too_hard', 'the parent sees the tap');
set local request.jwt.claims = '{"sub":"d1111111-0000-0000-0000-000000000002","role":"authenticated"}';
select is((select count(*)::int from public.lesson_feelings), 0, 'another family does not');

select * from finish();
rollback;

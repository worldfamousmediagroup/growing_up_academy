-- Restricted child sessions and rate limiting.
begin;
create extension if not exists pgtap with schema extensions;
select plan(22);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('55555555-5555-5555-5555-555555555555', 'parent.d@example.test', '{"display_name":"Parent D"}', 'authenticated', 'authenticated'),
  ('66666666-6666-6666-6666-666666666666', 'parent.e@example.test', '{"display_name":"Parent E"}', 'authenticated', 'authenticated');

create temporary table t as
select (select id from public.households where created_by = '55555555-5555-5555-5555-555555555555') as house_d,
       (select id from public.households where created_by = '66666666-6666-6666-6666-666666666666') as house_e,
       (select id from public.divisions where slug = 'junior') as junior,
       (select id from public.lessons where status = 'published' limit 1) as live_lesson,
       (select id from public.lessons where status = 'draft' limit 1) as draft_lesson;
grant select on t to anon, authenticated;

insert into public.consent_records (household_id, given_by, notice_version, method, signer_name)
select house_d, '55555555-5555-5555-5555-555555555555', 'test', 'email_plus', 'Parent D' from t;
insert into public.child_profiles (household_id, nickname, birth_year, division_id)
select house_d, 'Dina', 2018, junior from t;
-- The other family's achievement row, to check a child cannot touch it.
insert into public.consent_records (household_id, given_by, notice_version, method, signer_name)
select house_e, '66666666-6666-6666-6666-666666666666', 'test', 'email_plus', 'Parent E' from t;
insert into public.child_profiles (household_id, nickname, birth_year, division_id)
select house_e, 'Eli', 2017, junior from t;
create temporary table ach as select a.id from public.achievements a join public.badges b on b.id = a.badge_id join public.achievement_programs ap on ap.id = b.achievement_program_id where ap.slug = 'charm-school-handbook' order by a.number, a.id limit 2;
grant select on ach to anon, authenticated;
update public.achievements set status = 'published' where id in (select id from ach);
create temporary table other as
with s as (
  insert into public.achievement_submissions (household_id, child_id, achievement_id, status)
  select t.house_e, c.id, (select id from ach order by id limit 1), 'in_progress' from t, public.child_profiles c
  where c.nickname = 'Eli'
  returning id
) select id from s;
grant select on other to anon, authenticated;

create temporary table tok (name text primary key, token text);
grant select, insert on tok to anon, authenticated;

-- A parent opens child mode for their own child.
set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}';
insert into tok select 'dina', public.child_session_open((select id from public.child_profiles where nickname = 'Dina'));
select ok((select token ~ '^[0-9a-f]{64}$' from tok where name = 'dina'), 'opening child mode returns a 32-byte random token');
select throws_ok(
  $$ select public.child_session_open((select id from public.child_profiles where nickname = 'Eli')) $$,
  '42501', null, 'a parent cannot open another family''s child');
select is((select count(*)::int from public.child_device_sessions), 1, 'the parent sees their own child session');
select ok((select token_hash <> (select token from tok where name = 'dina') from public.child_device_sessions), 'only a hash of the token is stored');
select throws_ok(
  $$ insert into public.child_device_sessions (token_hash, child_id, household_id) select 'x', id, household_id from public.child_profiles where nickname = 'Dina' $$,
  '42501', null, 'sessions cannot be created by inserting directly');

-- The device now holds only the token: it acts as anon.
reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select is((select public.child_me((select token from tok where name = 'dina')) ->> 'nickname'), 'Dina', 'the token resolves to its child');
select ok((select public.child_me((select token from tok where name = 'dina')) ->> 'birth_year') is null, 'the child view leaves out the birth year');
select is(public.child_me(repeat('0', 64)), null, 'an unknown token resolves to nothing');
select is((select count(*)::int from public.child_profiles), 0, 'the token gives no direct table access');
select ok(public.child_mark_lesson((select token from tok where name = 'dina'), (select live_lesson from t), false), 'a live lesson can be started');
select ok(not public.child_mark_lesson((select token from tok where name = 'dina'), (select draft_lesson from t), true), 'a draft lesson cannot be recorded');
select ok(public.child_mark_lesson((select token from tok where name = 'dina'), (select live_lesson from t), true), 'a live lesson can be finished');
select ok(public.child_mark_lesson((select token from tok where name = 'dina'), (select live_lesson from t), false), 'opening it again is allowed');
select is((select public.child_progress((select token from tok where name = 'dina')) -> 0 ->> 'status'), 'completed', 'opening a finished lesson again keeps it finished');

select ok(not public.child_send_for_review((select token from tok where name = 'dina'),
  (select id from other), 'mine now'), 'a child cannot touch another family''s challenge');
select ok(public.child_start_achievement((select token from tok where name = 'dina'),
  (select id from ach order by id desc limit 1)), 'a child can start a published challenge');

select throws_ok($$ select public.child_session_child('x') $$, '42501', null, 'the internal lookup is not callable from the device');
select throws_ok($$ select public.rate_limit_take('k', 1, 60) $$, '42501', null, 'the rate limiter is not callable from the device');

-- Ending the session, and revoked consent, both close it.
select public.child_session_close((select token from tok where name = 'dina'));
select is(public.child_me((select token from tok where name = 'dina')), null, 'a closed session resolves to nothing');

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated"}';
insert into tok select 'again', public.child_session_open((select id from public.child_profiles where nickname = 'Dina'));
reset role;
update public.consent_records set revoked_at = now() where household_id = (select house_d from t);
select is(public.child_me((select token from tok where name = 'again')), null, 'revoking consent ends open child sessions');

-- Rate limiting counts per key and window.
select ok(public.rate_limit_take('test-key', 2, 60) and public.rate_limit_take('test-key', 2, 60), 'attempts up to the limit are allowed');
select ok(not public.rate_limit_take('test-key', 2, 60), 'the next attempt in the window is refused');

select * from finish();
rollback;

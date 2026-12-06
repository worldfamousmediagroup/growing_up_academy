-- Kid sign-in: family code + picture code, lockouts, consent, parent controls.
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a1a1a1a1-0000-0000-0000-000000000001', 'kid.parent.k@example.test', '{"display_name":"Parent K"}', 'authenticated', 'authenticated'),
  ('a1a1a1a1-0000-0000-0000-000000000002', 'kid.parent.l@example.test', '{"display_name":"Parent L"}', 'authenticated', 'authenticated');

create temporary table t as
select (select id from public.households where created_by = 'a1a1a1a1-0000-0000-0000-000000000001') as house_k,
       (select id from public.households where created_by = 'a1a1a1a1-0000-0000-0000-000000000002') as house_l,
       (select id from public.divisions where slug = 'junior') as junior;
grant select on t to anon, authenticated;

insert into public.subscriptions (household_id, plan_id, status)
select house_k, (select id from public.plans where slug = 'family'), 'active' from t;
insert into public.consent_records (household_id, given_by, notice_version, method, signer_name)
select house_k, 'a1a1a1a1-0000-0000-0000-000000000001', 'test', 'email_plus', 'Parent K' from t;
insert into public.child_profiles (household_id, nickname, birth_year, division_id)
select house_k, 'Kiki', 2017, junior from t;
insert into public.child_profiles (household_id, nickname, birth_year, division_id)
select house_k, 'Kofi', 2016, junior from t;
insert into public.consent_records (household_id, given_by, notice_version, method, signer_name)
select house_l, 'a1a1a1a1-0000-0000-0000-000000000002', 'test', 'email_plus', 'Parent L' from t;
insert into public.child_profiles (household_id, nickname, birth_year, division_id)
select house_l, 'Lumi', 2017, junior from t;

create temporary table kids as select nickname, id from public.child_profiles where nickname in ('Kiki', 'Kofi', 'Lumi');
grant select on kids to anon, authenticated;
create temporary table v (name text primary key, value text);
grant select, insert, update on v to anon, authenticated;

-- Parent K sets things up.
set local role authenticated;
set local request.jwt.claims = '{"sub":"a1a1a1a1-0000-0000-0000-000000000001","role":"authenticated"}';
insert into v select 'code', public.household_family_code();
select ok((select value ~ '^[A-Z]{4,6}-[0-9]{4}$' from v where name = 'code'), 'a family code looks like SUNNY-4821');
select is(public.household_family_code(), (select value from v where name = 'code'), 'the family code stays the same until renewed');
select throws_ok($$ select count(*) from public.child_sign_in $$, '42501', null, 'parents cannot read picture code hashes directly');
select throws_ok(
  $$ select public.child_kid_sign_in_set((select id from kids where nickname = 'Kiki'), true, 'star-apple') $$,
  '22023', null, 'a picture code must be 4 pictures');
select public.child_kid_sign_in_set((select id from kids where nickname = 'Kofi'), true, null);
select is((public.child_kid_sign_in_state((select id from kids where nickname = 'Kofi')) ->> 'enabled')::boolean, false,
  'kid sign-in cannot be on without a picture code');
select public.child_kid_sign_in_set((select id from kids where nickname = 'Kiki'), true, 'star-apple-rocket-cat');
select is((public.child_kid_sign_in_state((select id from kids where nickname = 'Kiki')) ->> 'enabled')::boolean, true,
  'a parent turns kid sign-in on with a picture code');

-- Parent L cannot touch Parent K's child.
set local request.jwt.claims = '{"sub":"a1a1a1a1-0000-0000-0000-000000000002","role":"authenticated"}';
select throws_ok(
  $$ select public.child_kid_sign_in_set((select id from kids where nickname = 'Kiki'), false, null) $$,
  '42501', null, 'another family cannot change a child''s sign-in');

-- The device acts as anon.
reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select is(jsonb_array_length(public.kid_family_children((select value from v where name = 'code'))), 1,
  'the family code lists only children with kid sign-in on');
select is(public.kid_family_children((select lower(value) from v where name = 'code')) -> 0 ->> 'nickname', 'Kiki',
  'the family code is not case sensitive');
select is(jsonb_array_length(public.kid_family_children('NOPE-0000')), 0, 'an unknown family code lists nobody');
select is(public.kid_sign_in((select value from v where name = 'code'), (select id from kids where nickname = 'Kofi'), 'star-apple-rocket-cat') ->> 'error',
  'unavailable', 'a child without kid sign-in cannot sign in');
select is(public.kid_sign_in((select value from v where name = 'code'), (select id from kids where nickname = 'Kiki'), 'cat-rocket-apple-star') ->> 'error',
  'wrong', 'the wrong pictures are refused');
insert into v select 'token', public.kid_sign_in((select value from v where name = 'code'), (select id from kids where nickname = 'Kiki'), 'star-apple-rocket-cat') ->> 'token';
select ok((select value ~ '^[0-9a-f]{64}$' from v where name = 'token'), 'the right pictures open a child session');
select is(public.child_me((select value from v where name = 'token')) ->> 'nickname', 'Kiki', 'the session is the child''s own');
select is(public.child_session_via((select value from v where name = 'token')), 'kid', 'the session is marked as opened by the child');

-- Five wrong tries lock it for 15 minutes, even with the right code.
select public.kid_sign_in((select value from v where name = 'code'), (select id from kids where nickname = 'Kiki'), 'moon-moon-moon-moon') from generate_series(1, 4);
select is(public.kid_sign_in((select value from v where name = 'code'), (select id from kids where nickname = 'Kiki'), 'moon-moon-moon-moon') ->> 'error',
  'locked', 'the fifth wrong try locks kid sign-in');
select is(public.kid_sign_in((select value from v where name = 'code'), (select id from kids where nickname = 'Kiki'), 'star-apple-rocket-cat') ->> 'error',
  'locked', 'while locked, even the right code is refused');

-- Parent K sees the tries and turns it off, which ends the child's own sessions.
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"a1a1a1a1-0000-0000-0000-000000000001","role":"authenticated"}';
select is((select count(*)::int from public.child_sign_in_events where succeeded), 1, 'the parent sees successful sign-ins');
select public.child_kid_sign_in_set((select id from kids where nickname = 'Kiki'), false, null);
reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select is(public.child_me((select value from v where name = 'token')), null, 'turning kid sign-in off ends the child''s session');

-- No consent, no sign-in.
reset role;
update public.consent_records set revoked_at = now() where household_id = (select house_k from t);
set local role anon;
select is(jsonb_array_length(public.kid_family_children((select value from v where name = 'code'))), 0,
  'without active consent the family code lists nobody');

select * from finish();
rollback;

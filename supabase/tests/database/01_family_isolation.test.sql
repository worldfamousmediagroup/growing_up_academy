-- Row-level security tests: one family can never see or change another
-- family's data, consent is required before a child exists, and only adults
-- in the household can review a child's achievement.
begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

-- Two families and one staff member.
insert into auth.users (id, email, raw_user_meta_data, aud, role)
values
  ('11111111-1111-1111-1111-111111111111', 'parent.a@example.test', '{"display_name":"Parent A"}', 'authenticated', 'authenticated'),
  ('22222222-2222-2222-2222-222222222222', 'parent.b@example.test', '{"display_name":"Parent B"}', 'authenticated', 'authenticated'),
  ('33333333-3333-3333-3333-333333333333', 'editor@example.test', '{"display_name":"Editor"}', 'authenticated', 'authenticated');
insert into public.staff_roles (user_id, role) values ('33333333-3333-3333-3333-333333333333', 'content_editor');

select is(
  (select count(*)::int from public.households where created_by = '11111111-1111-1111-1111-111111111111'),
  1, 'registration creates a household for the new parent'
);

create temporary table ids as
select
  (select id from public.households where created_by = '11111111-1111-1111-1111-111111111111') as house_a,
  (select id from public.households where created_by = '22222222-2222-2222-2222-222222222222') as house_b,
  (select id from public.divisions where slug = 'junior') as junior;
grant select on ids to authenticated;

-- ---------------------------------------------------------------- Parent A
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select is((select count(*)::int from public.households), 1, 'parent A sees only their own household');

select throws_ok(
  $$ insert into public.child_profiles (household_id, nickname, birth_year, division_id)
     select house_a, 'Ava', 2018, junior from ids $$,
  '42501', null, 'a child profile cannot be created before parental consent'
);

select lives_ok(
  $$ insert into public.consent_records (household_id, given_by, notice_version, method, signer_name)
     select house_a, '11111111-1111-1111-1111-111111111111', '2026-12-draft', 'email_plus', 'Parent A' from ids $$,
  'a parent records consent for their own household'
);

select throws_ok(
  $$ insert into public.consent_records (household_id, given_by, notice_version, method, signer_name)
     select house_b, '11111111-1111-1111-1111-111111111111', '2026-12-draft', 'email_plus', 'Parent A' from ids $$,
  '42501', null, 'a parent cannot record consent for another household'
);

select throws_ok(
  $$ update public.consent_records set signer_name = 'Someone else' $$,
  '42501', null, 'consent text cannot be edited after it is given'
);

select throws_ok(
  $$ insert into public.child_profiles (household_id, nickname, birth_year, division_id)
     select house_a, 'x@evil', 2018, junior from ids $$,
  '23514', null, 'nicknames are limited to letters, numbers and spaces'
);

select lives_ok(
  $$ insert into public.child_profiles (household_id, nickname, birth_year, division_id)
     select house_a, 'Ava', 2018, junior from ids $$,
  'after consent, the parent can add a child'
);

select throws_ok(
  $$ insert into public.child_profiles (household_id, nickname, birth_year, division_id)
     select house_a, 'Ben', 2017, junior from ids $$,
  'P0001', 'child profile limit reached for this plan', 'the free plan allows one child profile'
);

select throws_ok(
  $$ insert into public.programs (slug, name) values ('hack', 'Hack') $$,
  '42501', null, 'a parent cannot create curriculum'
);

select is((select count(*)::int from public.audit_log), 0, 'a parent cannot read the audit log');

select throws_ok(
  $$ insert into public.subscriptions (household_id, plan_id, status)
     select house_a, (select id from public.plans where slug = 'family'), 'active' from ids $$,
  '42501', null, 'a parent cannot grant themselves a paid subscription'
);

-- ---------------------------------------------------------------- Parent B
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';

select is((select count(*)::int from public.child_profiles), 0, 'parent B cannot see parent A''s child');
select is((select count(*)::int from public.consent_records), 0, 'parent B cannot see parent A''s consent');
select is((select count(*)::int from public.households), 1, 'parent B sees only their own household');

update public.child_profiles set nickname = 'Hacked';
select is(
  (select count(*)::int from public.child_profiles), 0,
  'parent B update touches nothing'
);
delete from public.child_profiles;

select throws_ok(
  $$ insert into public.lesson_progress (child_id, lesson_id, household_id)
     select (select id from public.child_profiles limit 1), (select id from public.lessons limit 1), house_a from ids $$,
  null, null, 'parent B cannot write progress into parent A''s household'
);

-- ---------------------------------------------------------------- Anonymous
reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select is((select count(*)::int from public.child_profiles), 0, 'anonymous visitors see no children');
select is((select count(*)::int from public.badges where status <> 'published'), 0, 'draft badges are hidden from the public');
select ok((select count(*) from public.programs) > 0, 'published programs are public');
select is((select count(*)::int from public.programs where slug = 'preparing-for-life'), 0, 'hidden programs are not public');

-- ---------------------------------------------------------------- Checks as superuser
reset role;
select is(
  (select nickname from public.child_profiles where household_id = (select house_a from ids)),
  'Ava', 'parent B''s update and delete did not change parent A''s child'
);

-- Only an adult in the household can approve an achievement.
select throws_ok(
  $$ insert into public.achievement_submissions (household_id, child_id, achievement_id, status, reviewed_by)
     select house_a, (select id from public.child_profiles where nickname = 'Ava' and household_id = ids.house_a),
            (select id from public.achievements limit 1), 'approved', '22222222-2222-2222-2222-222222222222' from ids $$,
  'P0001', 'only an adult in the household can review an achievement',
  'an adult from another household cannot approve'
);

select lives_ok(
  $$ insert into public.achievement_submissions (household_id, child_id, achievement_id, status, reviewed_by)
     select house_a, (select id from public.child_profiles where nickname = 'Ava' and household_id = ids.house_a),
            (select id from public.achievements limit 1), 'approved', '11111111-1111-1111-1111-111111111111' from ids $$,
  'the child''s own parent can approve'
);

select * from finish();
rollback;

-- Caregiver invites: bound to one email, single use, limited to the ticked
-- children and permissions, never a household member, removable.
begin;
create extension if not exists pgtap with schema extensions;
select plan(17);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a1111111-0000-0000-0000-000000000001', 'mom.cg@example.test', '{"display_name":"Mom"}', 'authenticated', 'authenticated'),
  ('a1111111-0000-0000-0000-000000000002', 'grandma.cg@example.test', '{"display_name":"Grandma"}', 'authenticated', 'authenticated'),
  ('a1111111-0000-0000-0000-000000000003', 'stranger.cg@example.test', '{"display_name":"Stranger"}', 'authenticated', 'authenticated');
create temporary table t as select
  (select id from public.households where created_by = 'a1111111-0000-0000-0000-000000000001') as house,
  (select id from public.divisions where slug = 'junior') as junior;
insert into public.subscriptions (household_id, plan_id, status) select house, (select id from public.plans where slug = 'family'), 'active' from t;
insert into public.child_profiles (household_id, nickname, birth_year, division_id) select house, 'Cara', 2017, junior from t;
insert into public.child_profiles (household_id, nickname, birth_year, division_id) select house, 'Dev', 2015, junior from t;
alter table t add column cara uuid, add column dev uuid, add column token text, add column sub uuid;
update t set cara = (select id from public.child_profiles where nickname = 'Cara' and household_id = t.house),
             dev = (select id from public.child_profiles where nickname = 'Dev' and household_id = t.house);
insert into public.achievements (badge_id, number, title) select id, 999, 'Test challenge' from public.badges limit 1;
insert into public.achievement_submissions (household_id, child_id, achievement_id, status)
  select house, cara, (select id from public.achievements where number = 999 and title = 'Test challenge'), 'ready_for_review' from t;
update t set sub = (select id from public.achievement_submissions where child_id = t.cara);
grant select, update on t to authenticated;
grant select on t to anon;

-- The parent creates an invite for Cara only.
set local role authenticated;
set local request.jwt.claims = '{"sub":"a1111111-0000-0000-0000-000000000001","role":"authenticated"}';
update t set token = public.create_household_invite('Grandma.CG@example.test', 'grandparent', array[cara], array['see_progress', 'approve_challenges']);
select ok((select token ~ '^[a-f0-9]{48}$' from t), 'an invite returns a long random link token');
select is((select email from public.household_invites), 'grandma.cg@example.test', 'the email is stored in lower case');
select isnt((select token_hash from public.household_invites), (select token from t), 'only a hash of the token is stored');
select throws_ok($$ select public.create_household_invite('x@example.test', 'caregiver', array[gen_random_uuid()], array['see_progress']) $$,
  '22023', null, 'children must come from your own family');
select throws_ok($$ select public.create_household_invite('mom.cg@example.test', 'caregiver', (select array[cara] from t), array['see_progress']) $$,
  '22023', null, 'you cannot invite yourself');
select throws_ok($$ select public.create_household_invite('y@example.test', 'caregiver', (select array[cara] from t), array['see_answers']) $$,
  '23514', null, 'only the three permissions exist');

-- Someone else signed in cannot use Grandma's link.
set local request.jwt.claims = '{"sub":"a1111111-0000-0000-0000-000000000003","role":"authenticated"}';
select throws_ok($$ select public.accept_household_invite((select token from t)) $$, '42501', null, 'an invite only works for its own email');
select is((select count(*)::int from public.household_invites), 0, 'other families cannot see the invite');

-- Anyone with the link sees who invited, but not the children's names.
set local role anon;
select is((select public.invite_preview((select token from t)) ->> 'inviter'), 'Mom', 'the invite page names the inviter');
select ok((select public.invite_preview((select token from t))::text not like '%Cara%'), 'the invite page does not show child names');
set local role authenticated;

-- Grandma accepts and sees Cara only, without becoming a household member.
set local request.jwt.claims = '{"sub":"a1111111-0000-0000-0000-000000000002","role":"authenticated"}';
select lives_ok($$ select public.accept_household_invite((select token from t)) $$, 'the invited person accepts');
select throws_ok($$ select public.accept_household_invite((select token from t)) $$, '22023', null, 'a link works only once');
select is((select jsonb_array_length(public.caregiver_children())), 1, 'the caregiver sees only the children they were invited for');
select ok(public.caregiver_child_view((select dev from t)) is null and (select count(*) from public.child_profiles where nickname in ('Cara', 'Dev')) = 0,
  'no access to other children or to the household tables');
select ok(not (public.caregiver_child_view((select cara from t)) ? 'plan'), 'parts the parent did not tick stay hidden');

-- Approving a challenge works with the permission.
select ok(public.caregiver_review_submission((select sub from t), 'approved', 'Well done!'), 'the caregiver approves a challenge');

-- The parent removes the caregiver; access ends.
set local request.jwt.claims = '{"sub":"a1111111-0000-0000-0000-000000000001","role":"authenticated"}';
select public.remove_caregiver((select id from public.household_caregivers));
set local request.jwt.claims = '{"sub":"a1111111-0000-0000-0000-000000000002","role":"authenticated"}';
select is((select jsonb_array_length(public.caregiver_children())), 0, 'a removed caregiver loses access');

select * from finish();
rollback;

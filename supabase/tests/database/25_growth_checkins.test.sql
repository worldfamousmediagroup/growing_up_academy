-- Monthly check-ins stay inside the family: no other family and no helper sees them.
begin;
create extension if not exists pgtap with schema extensions;
select plan(4);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('c1111111-0000-0000-0000-000000000001', 'ci.parent@example.test', '{"display_name":"P"}', 'authenticated', 'authenticated'),
  ('c1111111-0000-0000-0000-000000000002', 'ci.other@example.test', '{"display_name":"O"}', 'authenticated', 'authenticated'),
  ('c1111111-0000-0000-0000-000000000003', 'ci.helper@example.test', '{"display_name":"H"}', 'authenticated', 'authenticated');
create temporary table t as select
  (select id from public.households where created_by = 'c1111111-0000-0000-0000-000000000001') as house,
  (select id from public.divisions where slug = 'junior') as junior;
insert into public.child_profiles (household_id, nickname, birth_year, division_id) select house, 'Lio', 2017, junior from t;
alter table t add column kid uuid;
update t set kid = (select id from public.child_profiles where nickname = 'Lio' and household_id = t.house);
insert into public.household_caregivers (household_id, user_id, child_ids, permissions)
  select house, 'c1111111-0000-0000-0000-000000000003', array[kid], array['see_progress', 'see_plan', 'approve_challenges'] from t;
grant select on t to authenticated;

set local role authenticated;
set local request.jwt.claims = '{"sub":"c1111111-0000-0000-0000-000000000001","role":"authenticated"}';
select lives_ok($$ insert into public.parent_checkins (household_id, child_id, old_goals, new_goals, goal_progress, pace, wins)
  select house, kid, array['improve-manners'], array['encourage-sharing'], '{"improve-manners":"reached"}', 'too_hard', 'A win' from t $$,
  'a parent saves a check-in');
select throws_ok($$ insert into public.parent_checkins (household_id, child_id, pace) select house, kid, 'great' from t $$,
  '23514', null, 'pace has three fixed answers');

set local request.jwt.claims = '{"sub":"c1111111-0000-0000-0000-000000000002","role":"authenticated"}';
select is((select count(*)::int from public.parent_checkins), 0, 'another family cannot read it');
set local request.jwt.claims = '{"sub":"c1111111-0000-0000-0000-000000000003","role":"authenticated"}';
select is((select count(*)::int from public.parent_checkins), 0, 'a helper cannot read it, even with every permission');

select * from finish();
rollback;

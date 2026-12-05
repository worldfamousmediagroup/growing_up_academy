-- Academy World missions: answers are checked against the stored mission,
-- steps come in order, a finish counts once per play, the family's switch and
-- the owner's flag are respected, and families only see their own progress.
begin;
create extension if not exists pgtap with schema extensions;
select plan(23);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a6666666-6666-6666-6666-666666666666', 'world.a@example.test', '{"display_name":"A"}', 'authenticated', 'authenticated'),
  ('b7777777-7777-7777-7777-777777777777', 'world.b@example.test', '{"display_name":"B"}', 'authenticated', 'authenticated');

create temporary table t as select
  (select id from public.households where created_by = 'a6666666-6666-6666-6666-666666666666') as house_a,
  (select id from public.households where created_by = 'b7777777-7777-7777-7777-777777777777') as house_b,
  (select id from public.divisions where slug = 'junior') as junior;
grant select on t to anon, authenticated;
insert into public.consent_records (household_id, given_by, notice_version, method, signer_name)
  select house_a, 'a6666666-6666-6666-6666-666666666666'::uuid, 'test', 'email_plus'::public.consent_method, 'Parent A' from t union all
  select house_b, 'b7777777-7777-7777-7777-777777777777'::uuid, 'test', 'email_plus', 'Parent B' from t;
insert into public.child_profiles (household_id, nickname, birth_year, division_id)
  select house_a, 'Wren', 2017, junior from t union all
  select house_b, 'Zed', 2017, junior from t;
create temporary table kids as select
  (select c.id from public.child_profiles c, t where c.household_id = t.house_a) as wren,
  (select c.id from public.child_profiles c, t where c.household_id = t.house_b) as zed;
grant select on kids to anon, authenticated;

-- The answer checker, on the stored first mission.
create temporary table steps as
  select s ->> 'id' as id, s from public.world_mission_versions v
  join public.world_missions m on m.id = v.mission_id, jsonb_array_elements(v.definition -> 'steps') s
  where m.slug = 'a-seat-at-the-table';
grant select on steps to anon, authenticated;
select ok(public.world_check_step((select s from steps where id = 'greeting'), '{"choice":"thanks"}'), 'the best greeting is right');
select ok(not public.world_check_step((select s from steps where id = 'greeting'), '{"choice":"food"}'), 'another greeting is not');
select ok(public.world_check_step((select s from steps where id = 'set-table'),
  '{"placements":{"fork":"left","knife":"right-inner","spoon":"right-outer","glass":"top-right","napkin":"napkin"}}'), 'a correct place setting is right');
select ok(not public.world_check_step((select s from steps where id = 'set-table'),
  '{"placements":{"fork":"right-inner","knife":"left","spoon":"right-outer","glass":"top-right","napkin":"napkin"}}'), 'swapped fork and knife are not');
select ok(public.world_check_step((select s from steps where id = 'manners'), '{"order":["sit","wait","eat","thank"]}'), 'the right order is right');
select ok(not public.world_check_step((select s from steps where id = 'manners'), '{"order":["eat","sit","wait","thank"]}'), 'eating first is not');
select ok(public.world_check_step((select s from steps where id = 'reflect'), '{"choice":"cook"}'), 'any reflect choice is fine');

create temporary table tok (who text, token text);
grant select, insert on tok to anon, authenticated;
set local role authenticated;
set local request.jwt.claims = '{"sub":"a6666666-6666-6666-6666-666666666666","role":"authenticated"}';
insert into tok select 'wren', public.child_session_open((select wren from kids));
set local request.jwt.claims = '{"sub":"b7777777-7777-7777-7777-777777777777","role":"authenticated"}';
insert into tok select 'zed', public.child_session_open((select zed from kids));
reset role;

-- The owner's switch is off: the world is closed.
update public.feature_flags set enabled = false where key = 'academy_world';
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select ok(not (public.child_world((select token from tok where who = 'wren')) ->> 'open')::boolean, 'the world is closed while the flag is off');
select is(public.child_mission_step((select token from tok where who = 'wren'), 'a-seat-at-the-table', 'welcome', null) ->> 'reason', 'closed', 'no steps are saved while the flag is off');
reset role;
update public.feature_flags set enabled = true where key = 'academy_world';
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';

create temporary table w as select (select token from tok where who = 'wren') as tk;
grant select on w to anon;
select ok((public.child_world((select tk from w)) ->> 'open')::boolean, 'the world opens with the flag on');
select is(public.child_mission_step((select tk from w), 'a-seat-at-the-table', 'greeting', '{"choice":"thanks"}') ->> 'reason', 'order', 'steps cannot be skipped');
select is(public.child_mission_step((select tk from w), 'a-seat-at-the-table', 'welcome', null) ->> 'next_step', '1', 'the welcome is saved as a checkpoint');
select is(public.child_mission_step((select tk from w), 'a-seat-at-the-table', 'welcome', null) ->> 'next_step', '1', 'a retry of a saved step changes nothing');
select ok(not (public.child_mission_step((select tk from w), 'a-seat-at-the-table', 'greeting', '{"choice":"food"}') ->> 'correct')::boolean, 'a wrong answer is not saved');

-- Play the rest correctly.
select public.child_mission_step((select tk from w), 'a-seat-at-the-table', x.id, x.a::jsonb) from (values
  (1, 'greeting', '{"choice":"thanks"}'),
  (2, 'set-table', '{"placements":{"fork":"left","knife":"right-inner","spoon":"right-outer","glass":"top-right","napkin":"napkin"}}'),
  (3, 'napkin', '{"choice":"lap"}'),
  (4, 'order', '{"choice":"please"}'),
  (5, 'wait', null),
  (6, 'manners', '{"order":["sit","wait","eat","thank"]}'),
  (7, 'salt', '{"choice":"ask"}'),
  (8, 'reflect', '{"choice":"cook"}')
) as x(n, id, a) order by x.n;
create temporary table fin as select public.child_mission_step((select tk from w), 'a-seat-at-the-table', 'goodbye', null) as r;
grant select on fin to anon;
select ok((select (r ->> 'finished')::boolean and (r ->> 'first_time')::boolean from fin), 'the last step finishes the mission for the first time');
select is((select (m ->> 'times_completed')::int from jsonb_array_elements(public.child_world((select tk from w)) -> 'missions') m where m ->> 'slug' = 'a-seat-at-the-table'), 1, 'it counts once');
select is((select (m ->> 'next_step')::int from jsonb_array_elements(public.child_world((select tk from w)) -> 'missions') m where m ->> 'slug' = 'a-seat-at-the-table'), 0, 'a finished mission starts again from the beginning');
reset role;

-- Parents see their own child's progress only, and can turn the world off.
set local role authenticated;
set local request.jwt.claims = '{"sub":"a6666666-6666-6666-6666-666666666666","role":"authenticated"}';
select is((select reflection from public.world_mission_progress), 'cook', 'the parent sees the reflection pick');
update public.world_mission_progress set times_completed = 99;
select is((select times_completed from public.world_mission_progress), 1, 'parents cannot change progress');
insert into public.world_preferences (child_id, household_id) select wren, house_a from kids, t;
update public.world_preferences set enabled = false;
set local request.jwt.claims = '{"sub":"b7777777-7777-7777-7777-777777777777","role":"authenticated"}';
select is((select count(*)::int from public.world_mission_progress), 0, 'another family sees no progress');
reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select ok(not (public.child_world((select tk from w)) ->> 'three_d')::boolean, 'a parent can turn 3D off for one child');
select ok((public.child_world((select tk from w)) ->> 'open')::boolean, 'the mission still plays as Classic picture cards');
select ok((public.child_world((select token from tok where who = 'zed')) ->> 'three_d')::boolean, 'other children are not affected');

select * from finish();
rollback;

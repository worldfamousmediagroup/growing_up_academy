-- The Grocery Store Challenge: the new sort and shop answers are checked in
-- the database exactly like in the browser, and the adventure is Premium
-- (only the starter adventure is free).
begin;
create extension if not exists pgtap with schema extensions;
select plan(16);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('c8888888-8888-8888-8888-888888888888', 'shop.free@example.test', '{"display_name":"Free"}', 'authenticated', 'authenticated'),
  ('d9999999-9999-9999-9999-999999999999', 'shop.premium@example.test', '{"display_name":"Premium"}', 'authenticated', 'authenticated');

create temporary table t as select
  (select id from public.households where created_by = 'c8888888-8888-8888-8888-888888888888') as free_house,
  (select id from public.households where created_by = 'd9999999-9999-9999-9999-999999999999') as premium_house,
  (select id from public.divisions where slug = 'junior') as junior;
grant select on t to anon, authenticated;
insert into public.subscriptions (household_id, plan_id, status)
  select premium_house, (select id from public.plans where slug = 'premium'), 'active' from t;
insert into public.consent_records (household_id, given_by, notice_version, method, signer_name)
  select free_house, 'c8888888-8888-8888-8888-888888888888'::uuid, 'test', 'email_plus'::public.consent_method, 'Parent F' from t union all
  select premium_house, 'd9999999-9999-9999-9999-999999999999'::uuid, 'test', 'email_plus', 'Parent P' from t;
insert into public.child_profiles (household_id, nickname, birth_year, division_id)
  select free_house, 'Finn', 2017, junior from t union all
  select premium_house, 'Pia', 2017, junior from t;
create temporary table kids as select
  (select c.id from public.child_profiles c, t where c.household_id = t.free_house) as finn,
  (select c.id from public.child_profiles c, t where c.household_id = t.premium_house) as pia;
grant select on kids to anon, authenticated;

create temporary table steps as
  select s ->> 'id' as id, s from public.world_mission_versions v
  join public.world_missions m on m.id = v.mission_id, jsonb_array_elements(v.definition -> 'steps') s
  where m.slug = 'grocery-store-challenge';
grant select on steps to anon, authenticated;

select is((select is_premium from public.world_missions where slug = 'grocery-store-challenge'), true, 'the grocery adventure is Premium');
select is((select count(*)::int from steps), 10, 'the stored mission has ten steps');

-- Sort: every card in its group.
select ok(public.world_check_step((select s from steps where id = 'needs-wants'),
  '{"placements":{"bread":"need","apples":"need","cheese":"need","water":"need","candy":"want","toy":"want","balloons":"want"}}'), 'needs and wants sorted right');
select ok(not public.world_check_step((select s from steps where id = 'needs-wants'),
  '{"placements":{"bread":"need","apples":"need","cheese":"need","water":"need","candy":"need","toy":"want","balloons":"want"}}'), 'candy is not a need');
select ok(not public.world_check_step((select s from steps where id = 'needs-wants'),
  '{"placements":{"bread":"need","apples":"need"}}'), 'half sorted is not done');

-- Shop: every need, nothing unknown or repeated, inside the budget.
select ok(public.world_check_step((select s from steps where id = 'basket'), '{"basket":["bread","apples","cheese","water"]}'), 'the four needs fit 10 dollars');
select ok(public.world_check_step((select s from steps where id = 'basket'), '{"basket":["water","cheese","sticker","apples","bread"]}'), 'a 1 dollar sticker still fits, in any order');
select ok(not public.world_check_step((select s from steps where id = 'basket'), '{"basket":["bread","apples","cheese","water","candy"]}'), 'candy on top goes over the budget');
select ok(not public.world_check_step((select s from steps where id = 'basket'), '{"basket":["bread","apples","cheese"]}'), 'a missing need is not done');
select ok(not public.world_check_step((select s from steps where id = 'basket'), '{"basket":["bread","apples","cheese","water","water"]}'), 'the same item twice is refused');
select ok(not public.world_check_step((select s from steps where id = 'basket'), '{"basket":["bread","apples","cheese","water","gold"]}'), 'an item that is not in the store is refused');
select ok(not public.world_check_step((select s from steps where id = 'basket'), '{"choice":"bread"}'), 'a basket answer is needed');

create temporary table tok (who text, token text);
grant select, insert on tok to anon, authenticated;
set local role authenticated;
set local request.jwt.claims = '{"sub":"c8888888-8888-8888-8888-888888888888","role":"authenticated"}';
insert into tok select 'finn', public.child_session_open((select finn from kids));
set local request.jwt.claims = '{"sub":"d9999999-9999-9999-9999-999999999999","role":"authenticated"}';
insert into tok select 'pia', public.child_session_open((select pia from kids));
reset role;
update public.feature_flags set enabled = true where key = 'academy_world';

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select is((select (m ->> 'locked')::boolean from jsonb_array_elements(public.child_world((select token from tok where who = 'finn')) -> 'missions') m where m ->> 'slug' = 'grocery-store-challenge'),
  true, 'a free family sees the adventure as locked');
select is(public.child_mission_step((select token from tok where who = 'finn'), 'grocery-store-challenge', 'welcome', null) ->> 'reason', 'premium', 'a free family cannot save steps');
select is(public.child_mission_step((select token from tok where who = 'pia'), 'grocery-store-challenge', 'welcome', null) ->> 'next_step', '1', 'a Premium family saves the first step');
select is(public.child_mission_step((select token from tok where who = 'pia'), 'grocery-store-challenge', 'needs-wants',
  '{"placements":{"bread":"need","apples":"need","cheese":"need","water":"need","candy":"want","toy":"want","balloons":"want"}}') ->> 'next_step', '2', 'a right sort saves the next checkpoint');
reset role;

select * from finish();
rollback;

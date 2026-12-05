-- Every Ability, Phase Three part 2: talk boards and goal milestones are
-- private to the household, the child device reads only its own, and only a
-- grown-up marks a goal step reached.
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('e4e4e4e4-e4e4-e4e4-e4e4-e4e4e4e4e4e4', 'parent.p3a@example.test', '{"display_name":"Parent A"}', 'authenticated', 'authenticated'),
  ('e5e5e5e5-e5e5-e5e5-e5e5-e5e5e5e5e5e5', 'parent.p3b@example.test', '{"display_name":"Parent B"}', 'authenticated', 'authenticated'),
  ('e6e6e6e6-e6e6-e6e6-e6e6-e6e6e6e6e6e6', 'support.p3@example.test', '{"display_name":"Support"}', 'authenticated', 'authenticated');
insert into public.staff_roles (user_id, role) values ('e6e6e6e6-e6e6-e6e6-e6e6-e6e6e6e6e6e6', 'support');

create temporary table t as
select (select id from public.households where created_by = 'e4e4e4e4-e4e4-e4e4-e4e4-e4e4e4e4e4e4') as house1,
       (select id from public.households where created_by = 'e5e5e5e5-e5e5-e5e5-e5e5-e5e5e5e5e5e5') as house2,
       (select id from public.divisions where slug = 'junior') as junior;
grant select on t to anon, authenticated;
-- A family plan, so house 1 can have two children.
insert into public.subscriptions (household_id, plan_id, status)
select house1, (select id from public.plans where slug = 'family'), 'active' from t;

insert into public.consent_records (household_id, given_by, notice_version, method, signer_name)
select house1, 'e4e4e4e4-e4e4-e4e4-e4e4-e4e4e4e4e4e4'::uuid, 'test', 'email_plus'::public.consent_method, 'Parent A' from t
union all
select house2, 'e5e5e5e5-e5e5-e5e5-e5e5-e5e5e5e5e5e5'::uuid, 'test', 'email_plus'::public.consent_method, 'Parent B' from t;
insert into public.child_profiles (household_id, nickname, birth_year, division_id)
select house1, 'Ada', 2017, junior from t union all select house1, 'Ben', 2018, junior from t union all select house2, 'Cal', 2016, junior from t;
create temporary table kid as select id, household_id, nickname from public.child_profiles where nickname in ('Ada', 'Ben', 'Cal');
grant select on kid to anon, authenticated;
create temporary table tok (who text, token text);
grant select, insert on tok to anon, authenticated;

set local role authenticated;
set local request.jwt.claims = '{"sub":"e4e4e4e4-e4e4-e4e4-e4e4-e4e4e4e4e4e4","role":"authenticated"}';

-- Talk boards.
select lives_ok($$ insert into public.talk_boards (household_id, child_id, title, cells, columns)
  select household_id, id, 'My needs', '[{"icon":"💧","label":"Drink, please"},{"icon":"🌿","label":"I need a break"}]', 3 from kid where nickname = 'Ada' $$,
  'a parent builds a talk board');
select throws_ok($$ insert into public.talk_boards (household_id, child_id, title, cells)
  select household_id, id, 'Too big', (select jsonb_agg(jsonb_build_object('icon','⭐','label','Cell ' || n)) from generate_series(1, 25) n) from kid where nickname = 'Ada' $$,
  '23514', null, 'a talk board has at most 24 pictures');
select throws_ok($$ insert into public.talk_boards (household_id, child_id, title, cells, columns)
  select household_id, id, 'Odd', '[{"icon":"⭐","label":"x"}]', 9 from kid where nickname = 'Ada' $$,
  '23514', null, 'columns stay between 2 and 6');

-- Goals and milestones.
insert into public.learning_goals (household_id, child_id, title)
select household_id, id, 'Ask for a break when I need one' from kid where nickname = 'Ada';
insert into public.learning_goals (household_id, child_id, title)
select household_id, id, 'Tie my shoes' from kid where nickname = 'Ben';
create temporary table goal as select g.id, g.child_id, k.nickname from public.learning_goals g join kid k on k.id = g.child_id;
grant select on goal to anon, authenticated;
select lives_ok($$ insert into public.goal_milestones (goal_id, household_id, child_id, title, sort_order)
  select g.id, k.household_id, k.id, s.title, s.n from goal g join kid k on k.id = g.child_id,
    (values (0, 'Point to my break card'), (1, 'Use my break card once this week')) s(n, title)
  where k.nickname = 'Ada' $$,
  'a parent adds small steps to a goal');
select throws_ok($$ insert into public.goal_milestones (goal_id, household_id, child_id, title)
  select (select id from goal where nickname = 'Ben'), household_id, id, 'Wrong child' from kid where nickname = 'Ada' $$,
  'P0001', 'milestone goal does not belong to child', 'a step must belong to a goal of the same child');
select throws_ok($$ insert into public.goal_milestones (goal_id, household_id, child_id, title)
  select g.id, k.household_id, k.id, 'Step ' || n from goal g join kid k on k.id = g.child_id, generate_series(1, 9) n where k.nickname = 'Ada' $$,
  'P0001', 'too many milestones', 'a goal has at most 10 steps');
select throws_ok($$ update public.goal_milestones set how_done = array['by magic'] where title = 'Point to my break card' $$,
  '23514', null, 'how a step was done uses the same choices as challenges');
select lives_ok($$ update public.goal_milestones set reached_at = now(), how_done = array['visual_support'] where title = 'Point to my break card' $$,
  'a parent marks a step reached, with how it was done');
insert into tok select 'ada', public.child_session_open((select id from kid where nickname = 'Ada'));
insert into tok select 'ben', public.child_session_open((select id from kid where nickname = 'Ben'));

-- Another family and support staff see nothing.
set local request.jwt.claims = '{"sub":"e5e5e5e5-e5e5-e5e5-e5e5-e5e5e5e5e5e5","role":"authenticated"}';
select is((select count(*)::int from public.talk_boards), 0, 'another family cannot read the talk boards');
select is((select count(*)::int from public.goal_milestones), 0, 'another family cannot read goal steps');
select throws_ok($$ insert into public.talk_boards (household_id, child_id, title, cells)
  select household_id, id, 'Sneaky', '[{"icon":"⭐","label":"x"}]' from kid where nickname = 'Ada' $$,
  '42501', null, 'another family cannot add a talk board for that child');
set local request.jwt.claims = '{"sub":"e6e6e6e6-e6e6-e6e6-e6e6-e6e6e6e6e6e6","role":"authenticated"}';
select is((select count(*)::int from public.talk_boards), 0, 'support staff cannot read talk boards');
select is((select count(*)::int from public.goal_milestones), 0, 'support staff cannot read goal steps');

-- The child device reads only its own, and cannot change anything.
reset role;
set local role anon;
select is(jsonb_array_length(public.child_talk_boards((select token from tok where who = 'ada'))), 1, 'the child sees their talk board');
select is(jsonb_array_length(public.child_talk_boards((select token from tok where who = 'ben'))), 0, 'a sibling does not see it');
select is((select jsonb_agg(m - 'goal_id') from jsonb_array_elements(public.child_goal_milestones((select token from tok where who = 'ada'))) m),
  '[{"title": "Point to my break card", "reached": true}, {"title": "Use my break card once this week", "reached": false}]'::jsonb,
  'the child sees their goal steps in order, with what is reached');
select throws_ok($$ insert into public.talk_boards (household_id, child_id, title, cells)
  select household_id, id, 'x', '[{"icon":"⭐","label":"x"}]' from kid where nickname = 'Ada' $$,
  '42501', null, 'the child device cannot write talk boards directly');
select is(public.child_talk_boards('not-a-token'), '[]'::jsonb, 'no session, no boards');

reset role;
update public.learning_goals set status = 'paused' where child_id = (select id from kid where nickname = 'Ada');
set local role anon;
select is(public.child_goal_milestones((select token from tok where who = 'ada')), '[]'::jsonb, 'steps of a paused goal are not shown');

select * from finish();
rollback;

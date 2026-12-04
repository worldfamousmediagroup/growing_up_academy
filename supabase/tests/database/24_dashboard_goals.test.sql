-- Redesign Phase 1: the child device's goal list also shows goals a grown-up
-- marked achieved in the last 30 days, and nothing older or from another child.
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1', 'parent.dash1@example.test', '{"display_name":"Parent Dash"}', 'authenticated', 'authenticated');
insert into public.consent_records (household_id, given_by, notice_version, method, signer_name)
select id, 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1'::uuid, 'test', 'email_plus'::public.consent_method, 'Parent Dash'
from public.households where created_by = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1';
-- Two children need a paid plan (the free plan allows one child profile).
insert into public.subscriptions (household_id, plan_id, status)
select id, (select id from public.plans where slug = 'family'), 'active'
from public.households where created_by = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1';
insert into public.child_profiles (household_id, nickname, birth_year, division_id)
select h.id, n, 2016, (select id from public.divisions where slug = 'junior')
from public.households h, unnest(array['Dee', 'Eli']) n
where h.created_by = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1';

create temporary table kid as
select c.id, c.household_id, c.nickname from public.child_profiles c
join public.households h on h.id = c.household_id
where h.created_by = 'e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1';
insert into public.learning_goals (child_id, household_id, title, rank, status, achieved_at)
select id, household_id, 'Practice good table manners', 1, 'achieved', now() - interval '2 days' from kid where nickname = 'Dee'
union all select id, household_id, 'Old goal from long ago', 2, 'achieved', now() - interval '90 days' from kid where nickname = 'Dee'
union all select id, household_id, 'Learn to manage frustration', 3, 'active', null from kid where nickname = 'Dee'
union all select id, household_id, 'Eli''s own goal', 1, 'achieved', now() from kid where nickname = 'Eli';

create temporary table tok (token text);
grant select, insert on tok to anon, authenticated;
grant select on kid to authenticated;
set local role authenticated;
set local request.jwt.claims = '{"sub":"e1e1e1e1-e1e1-e1e1-e1e1-e1e1e1e1e1e1","role":"authenticated"}';
insert into tok select public.child_session_open((select id from kid where nickname = 'Dee'));
reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';

select is(jsonb_array_length(public.child_learning_profile((select token from tok)) -> 'goals'), 1, 'active goals are listed as before');
select is(jsonb_array_length(public.child_learning_profile((select token from tok)) -> 'achieved_goals'), 1, 'one recently achieved goal is listed');
select is(public.child_learning_profile((select token from tok)) -> 'achieved_goals' -> 0 ->> 'title', 'Practice good table manners', 'it is the child''s own recent goal');
select ok(not (public.child_learning_profile((select token from tok)) -> 'achieved_goals')::text like '%Old goal%', 'goals achieved over 30 days ago are left out');
select ok(not (public.child_learning_profile((select token from tok)) -> 'achieved_goals')::text like '%Eli%', 'a brother''s or sister''s goals are never shown');

select * from finish();
rollback;

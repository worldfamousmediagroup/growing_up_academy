-- My Growth Journey, student side: the child device reads only its own
-- approved plan (titles and links, never reasons), progress shows as done,
-- and the welcome saves only real interest choices.
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a4444444-4444-4444-4444-444444444444', 'adv.a@example.test', '{"display_name":"A"}', 'authenticated', 'authenticated'),
  ('b5555555-5555-5555-5555-555555555555', 'adv.b@example.test', '{"display_name":"B"}', 'authenticated', 'authenticated');

create temporary table t as select
  (select id from public.households where created_by = 'a4444444-4444-4444-4444-444444444444') as house_a,
  (select id from public.households where created_by = 'b5555555-5555-5555-5555-555555555555') as house_b,
  (select id from public.divisions where slug = 'junior') as junior,
  (select l.id from public.lessons l join public.courses c on c.id = l.course_id join public.programs p on p.id = c.program_id
     where p.slug = 'charm-school' order by c.sort_order, l.sort_order limit 1) as lesson,
  (select a.id from public.achievements a join public.badges b on b.id = a.badge_id where b.slug = 'manners' order by a.number limit 1) as challenge;
grant select on t to anon, authenticated;
insert into public.consent_records (household_id, given_by, notice_version, method, signer_name)
  select house_a, 'a4444444-4444-4444-4444-444444444444'::uuid, 'test', 'email_plus'::public.consent_method, 'Parent A' from t union all
  select house_b, 'b5555555-5555-5555-5555-555555555555'::uuid, 'test', 'email_plus', 'Parent B' from t;
insert into public.child_profiles (household_id, nickname, birth_year, division_id)
  select house_a, 'Ava', 2017, junior from t union all
  select house_b, 'Ben', 2017, junior from t;

-- An approved plan for Ava: a welcome, a lesson, a book, a challenge, a program and a removed item.
insert into public.learning_plans (household_id, child_id) select house_a, (select id from public.child_profiles where nickname = 'Ava' and household_id = house_a) from t;
insert into public.learning_plan_items (plan_id, household_id, kind, item_key, title, horizon, sort_order, reason, status, program_slug)
select p.id, house_a, k.kind, k.item_key, k.title, k.horizon, k.n, 'Because you selected manners.', k.status, k.program
from t, public.learning_plans p, (values
  ('welcome', 'welcome', 'Meet the Charm Crew', 7, 0, 'planned', null),
  ('lesson', 'lesson:' || (select lesson from t), 'First lesson', 7, 1, 'planned', 'charm-school'),
  ('storybook', 'storybook:the-first-class', 'The First Class', 7, 2, 'planned', 'charm-school'),
  ('achievement', 'achievement:' || (select challenge from t), 'Say please', 7, 3, 'planned', 'charm-school'),
  ('program', 'program:charm-school', 'Charm School', 30, 0, 'planned', 'charm-school'),
  ('storybook', 'storybook:a-seat-at-the-table', 'Removed book', 30, 4, 'removed', 'charm-school')
) as k(kind, item_key, title, horizon, n, status, program)
where p.household_id = t.house_a;
update public.learning_plans set status = 'approved', approved_at = now() where household_id = (select house_a from t);

create temporary table tok (who text, token text);
grant select, insert on tok to anon, authenticated;
set local role authenticated;
set local request.jwt.claims = '{"sub":"a4444444-4444-4444-4444-444444444444","role":"authenticated"}';
insert into tok select 'ava', public.child_session_open((select id from public.child_profiles where nickname = 'Ava'));
set local request.jwt.claims = '{"sub":"b5555555-5555-5555-5555-555555555555","role":"authenticated"}';
insert into tok select 'ben', public.child_session_open((select id from public.child_profiles where nickname = 'Ben'));

reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
create temporary table adv as select public.child_adventure((select token from tok where who = 'ava')) as a;

select ok((select (a ->> 'has_plan')::boolean from adv), 'the child sees their approved plan');
select is((select jsonb_array_length(a -> 'items') from adv), 4, 'removed items and programs are not listed as activities');
select ok((select not (a::text ~ 'Because you selected') from adv), 'the child never sees a reason from the parent''s answers');
select is((select a -> 'programs' -> 0 ->> 'title' from adv), 'Charm School', 'the program is listed by name');
select is((select i ->> 'href' from adv, jsonb_array_elements(a -> 'items') i where i ->> 'kind' = 'storybook'), '/student/book/the-first-class', 'a book links to the reader');
select ok((select not (a ->> 'welcome_done')::boolean from adv), 'the welcome has not been done yet');
select ok((select jsonb_array_length(a -> 'interests') > 10 from adv), 'interest choices come from the published questionnaire');

select ok(public.child_mark_lesson((select token from tok where who = 'ava'), (select lesson from t), true), 'Ava finishes the lesson');
select is((select i ->> 'state' from jsonb_array_elements(public.child_adventure((select token from tok where who = 'ava')) -> 'items') i where i ->> 'kind' = 'lesson'), 'done', 'a finished lesson shows as done');

select ok(public.child_finish_welcome((select token from tok where who = 'ava'), array['cooking', 'not-a-real-interest', 'sports']), 'Ava finishes the welcome');
select is((select public.child_adventure((select token from tok where who = 'ava')) -> 'favorites'), '["cooking", "sports"]'::jsonb, 'only real interest choices are saved');
select ok((select (public.child_adventure((select token from tok where who = 'ava')) ->> 'welcome_done')::boolean), 'the welcome is marked done');

select ok((select not (public.child_adventure((select token from tok where who = 'ben')) ->> 'has_plan')::boolean), 'a child without an approved plan sees no plan, and never another family''s');
select ok(public.child_adventure('not-a-real-token') is null, 'a bad token sees nothing');

select * from finish();
rollback;

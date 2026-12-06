-- Resilience and Mindset: premium checks and its own badge, counted apart from Charm School.
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('d9d9d9d9-dddd-dddd-dddd-dddddddddddd', 'parent.ad@example.test', '{"display_name":"Parent N"}', 'authenticated', 'authenticated'),
  ('e9e9e9e9-eeee-eeee-eeee-eeeeeeeeeeee', 'parent.ae@example.test', '{"display_name":"Parent O"}', 'authenticated', 'authenticated');

create temporary table t as
select (select id from public.households where created_by = 'd9d9d9d9-dddd-dddd-dddd-dddddddddddd') as free_house,
       (select id from public.households where created_by = 'e9e9e9e9-eeee-eeee-eeee-eeeeeeeeeeee') as premium_house,
       (select id from public.divisions where slug = 'junior') as junior,
       (select a.id from public.achievements a join public.badges b on b.id = a.badge_id where b.slug = 'resilience-and-mindset' and a.number = 1) as challenge,
       (select a.id from public.activities a join public.lessons l on l.id = a.lesson_id where l.slug = 'the-power-of-yet' and a.sort_order = 1) as quiz;
grant select on t to anon, authenticated;

insert into public.subscriptions (household_id, plan_id, status)
select premium_house, (select id from public.plans where slug = 'premium'), 'active' from t;
insert into public.consent_records (household_id, given_by, notice_version, method, signer_name)
select free_house, 'd9d9d9d9-dddd-dddd-dddd-dddddddddddd'::uuid, 'test', 'email_plus'::public.consent_method, 'Parent N' from t
union all
select premium_house, 'e9e9e9e9-eeee-eeee-eeee-eeeeeeeeeeee'::uuid, 'test', 'email_plus'::public.consent_method, 'Parent O' from t;
insert into public.child_profiles (household_id, nickname, birth_year, division_id)
select free_house, 'Bo', 2017, junior from t union all select premium_house, 'Bea', 2017, junior from t;

create temporary table tok (who text, token text);
grant select, insert on tok to anon, authenticated;
set local role authenticated;
set local request.jwt.claims = '{"sub":"d9d9d9d9-dddd-dddd-dddd-dddddddddddd","role":"authenticated"}';
insert into tok select 'bo', public.child_session_open((select id from public.child_profiles where nickname = 'Bo'));
set local request.jwt.claims = '{"sub":"e9e9e9e9-eeee-eeee-eeee-eeeeeeeeeeee","role":"authenticated"}';
insert into tok select 'bea', public.child_session_open((select id from public.child_profiles where nickname = 'Bea'));

reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select ok(not public.child_start_achievement((select token from tok where who = 'bo'), (select challenge from t)), 'a free family cannot start a Resilience and Mindset challenge');
select ok(not public.child_record_activity((select token from tok where who = 'bo'), (select quiz from t), true), 'a free family cannot save a Resilience and Mindset game');
select ok(public.child_start_achievement((select token from tok where who = 'bea'), (select challenge from t)), 'a premium child starts a Resilience and Mindset challenge');
select ok(public.child_record_activity((select token from tok where who = 'bea'), (select quiz from t), true), 'a premium child saves a Resilience and Mindset game');

reset role;
set local request.jwt.claims = '{"sub":"e9e9e9e9-eeee-eeee-eeee-eeeeeeeeeeee","role":"authenticated"}';
insert into public.achievement_submissions (household_id, child_id, achievement_id, status, reviewed_by)
select c.household_id, c.id, a.id, 'approved', 'e9e9e9e9-eeee-eeee-eeee-eeeeeeeeeeee'
from public.child_profiles c, public.achievements a join public.badges b on b.id = a.badge_id
where c.nickname = 'Bea' and b.slug = 'resilience-and-mindset'
on conflict (child_id, achievement_id) do update set status = 'approved', reviewed_by = excluded.reviewed_by;

select is((select count(*)::int from public.badge_awards w join public.badges b on b.id = w.badge_id
           where b.slug = 'resilience-and-mindset' and w.household_id = (select premium_house from t)), 1, 'ten approved challenges earn the Resilience and Mindset badge');
select is((select count(*)::int from public.certificates where household_id = (select premium_house from t) and kind = 'badge'), 1, 'and its certificate');
select is((select count(*)::int from public.level_awards where household_id = (select premium_house from t)), 0, 'they do not count toward Charm School levels');

select * from finish();
rollback;

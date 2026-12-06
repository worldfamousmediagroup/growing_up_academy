-- Emotional Intelligence: premium checks and its own badge, counted apart from Charm School.
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('d1d1d1d1-dddd-dddd-dddd-dddddddddddd', 'parent.n@example.test', '{"display_name":"Parent L"}', 'authenticated', 'authenticated'),
  ('e1e1e1e1-eeee-eeee-eeee-eeeeeeeeeeee', 'parent.o@example.test', '{"display_name":"Parent M"}', 'authenticated', 'authenticated');

create temporary table t as
select (select id from public.households where created_by = 'd1d1d1d1-dddd-dddd-dddd-dddddddddddd') as free_house,
       (select id from public.households where created_by = 'e1e1e1e1-eeee-eeee-eeee-eeeeeeeeeeee') as premium_house,
       (select id from public.divisions where slug = 'junior') as junior,
       (select a.id from public.achievements a join public.badges b on b.id = a.badge_id where b.slug = 'emotional-intelligence' and a.number = 1) as challenge,
       (select a.id from public.activities a join public.lessons l on l.id = a.lesson_id where l.slug = 'calm-down-toolbox' and a.sort_order = 1) as quiz;
grant select on t to anon, authenticated;

insert into public.subscriptions (household_id, plan_id, status)
select premium_house, (select id from public.plans where slug = 'premium'), 'active' from t;
insert into public.consent_records (household_id, given_by, notice_version, method, signer_name)
select free_house, 'd1d1d1d1-dddd-dddd-dddd-dddddddddddd'::uuid, 'test', 'email_plus'::public.consent_method, 'Parent L' from t
union all
select premium_house, 'e1e1e1e1-eeee-eeee-eeee-eeeeeeeeeeee'::uuid, 'test', 'email_plus'::public.consent_method, 'Parent M' from t;
insert into public.child_profiles (household_id, nickname, birth_year, division_id)
select free_house, 'Nia', 2017, junior from t union all select premium_house, 'Oli', 2017, junior from t;

create temporary table tok (who text, token text);
grant select, insert on tok to anon, authenticated;
set local role authenticated;
set local request.jwt.claims = '{"sub":"d1d1d1d1-dddd-dddd-dddd-dddddddddddd","role":"authenticated"}';
insert into tok select 'nia', public.child_session_open((select id from public.child_profiles where nickname = 'Nia'));
set local request.jwt.claims = '{"sub":"e1e1e1e1-eeee-eeee-eeee-eeeeeeeeeeee","role":"authenticated"}';
insert into tok select 'oli', public.child_session_open((select id from public.child_profiles where nickname = 'Oli'));

reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select ok(not public.child_start_achievement((select token from tok where who = 'nia'), (select challenge from t)), 'a free family cannot start a Emotional Intelligence challenge');
select ok(not public.child_record_activity((select token from tok where who = 'nia'), (select quiz from t), true), 'a free family cannot save a Emotional Intelligence game');
select ok(public.child_start_achievement((select token from tok where who = 'oli'), (select challenge from t)), 'a premium child starts a Emotional Intelligence challenge');
select ok(public.child_record_activity((select token from tok where who = 'oli'), (select quiz from t), true), 'a premium child saves a Emotional Intelligence game');

reset role;
set local request.jwt.claims = '{"sub":"e1e1e1e1-eeee-eeee-eeee-eeeeeeeeeeee","role":"authenticated"}';
insert into public.achievement_submissions (household_id, child_id, achievement_id, status, reviewed_by)
select c.household_id, c.id, a.id, 'approved', 'e1e1e1e1-eeee-eeee-eeee-eeeeeeeeeeee'
from public.child_profiles c, public.achievements a join public.badges b on b.id = a.badge_id
where c.nickname = 'Oli' and b.slug = 'emotional-intelligence'
on conflict (child_id, achievement_id) do update set status = 'approved', reviewed_by = excluded.reviewed_by;

select is((select count(*)::int from public.badge_awards w join public.badges b on b.id = w.badge_id
           where b.slug = 'emotional-intelligence' and w.household_id = (select premium_house from t)), 1, 'ten approved challenges earn the Emotional Intelligence badge');
select is((select count(*)::int from public.certificates where household_id = (select premium_house from t) and kind = 'badge'), 1, 'and its certificate');
select is((select count(*)::int from public.level_awards where household_id = (select premium_house from t)), 0, 'they do not count toward Charm School levels');

select * from finish();
rollback;

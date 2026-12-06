-- Safety and Awareness: premium checks and its own badge, counted apart from Charm School.
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('d8d8d8d8-dddd-dddd-dddd-dddddddddddd', 'parent.ab@example.test', '{"display_name":"Parent L"}', 'authenticated', 'authenticated'),
  ('e8e8e8e8-eeee-eeee-eeee-eeeeeeeeeeee', 'parent.ac@example.test', '{"display_name":"Parent M"}', 'authenticated', 'authenticated');

create temporary table t as
select (select id from public.households where created_by = 'd8d8d8d8-dddd-dddd-dddd-dddddddddddd') as free_house,
       (select id from public.households where created_by = 'e8e8e8e8-eeee-eeee-eeee-eeeeeeeeeeee') as premium_house,
       (select id from public.divisions where slug = 'junior') as junior,
       (select a.id from public.achievements a join public.badges b on b.id = a.badge_id where b.slug = 'safety-and-awareness' and a.number = 1) as challenge,
       (select a.id from public.activities a join public.lessons l on l.id = a.lesson_id where l.slug = 'fire-safety' and a.sort_order = 1) as quiz;
grant select on t to anon, authenticated;

insert into public.subscriptions (household_id, plan_id, status)
select premium_house, (select id from public.plans where slug = 'premium'), 'active' from t;
insert into public.consent_records (household_id, given_by, notice_version, method, signer_name)
select free_house, 'd8d8d8d8-dddd-dddd-dddd-dddddddddddd'::uuid, 'test', 'email_plus'::public.consent_method, 'Parent L' from t
union all
select premium_house, 'e8e8e8e8-eeee-eeee-eeee-eeeeeeeeeeee'::uuid, 'test', 'email_plus'::public.consent_method, 'Parent M' from t;
insert into public.child_profiles (household_id, nickname, birth_year, division_id)
select free_house, 'Abe', 2017, junior from t union all select premium_house, 'Ace', 2017, junior from t;

create temporary table tok (who text, token text);
grant select, insert on tok to anon, authenticated;
set local role authenticated;
set local request.jwt.claims = '{"sub":"d8d8d8d8-dddd-dddd-dddd-dddddddddddd","role":"authenticated"}';
insert into tok select 'abe', public.child_session_open((select id from public.child_profiles where nickname = 'Abe'));
set local request.jwt.claims = '{"sub":"e8e8e8e8-eeee-eeee-eeee-eeeeeeeeeeee","role":"authenticated"}';
insert into tok select 'ace', public.child_session_open((select id from public.child_profiles where nickname = 'Ace'));

reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select ok(not public.child_start_achievement((select token from tok where who = 'abe'), (select challenge from t)), 'a free family cannot start a Safety and Awareness challenge');
select ok(not public.child_record_activity((select token from tok where who = 'abe'), (select quiz from t), true), 'a free family cannot save a Safety and Awareness game');
select ok(public.child_start_achievement((select token from tok where who = 'ace'), (select challenge from t)), 'a premium child starts a Safety and Awareness challenge');
select ok(public.child_record_activity((select token from tok where who = 'ace'), (select quiz from t), true), 'a premium child saves a Safety and Awareness game');

reset role;
set local request.jwt.claims = '{"sub":"e8e8e8e8-eeee-eeee-eeee-eeeeeeeeeeee","role":"authenticated"}';
insert into public.achievement_submissions (household_id, child_id, achievement_id, status, reviewed_by)
select c.household_id, c.id, a.id, 'approved', 'e8e8e8e8-eeee-eeee-eeee-eeeeeeeeeeee'
from public.child_profiles c, public.achievements a join public.badges b on b.id = a.badge_id
where c.nickname = 'Ace' and b.slug = 'safety-and-awareness'
on conflict (child_id, achievement_id) do update set status = 'approved', reviewed_by = excluded.reviewed_by;

select is((select count(*)::int from public.badge_awards w join public.badges b on b.id = w.badge_id
           where b.slug = 'safety-and-awareness' and w.household_id = (select premium_house from t)), 1, 'ten approved challenges earn the Safety and Awareness badge');
select is((select count(*)::int from public.certificates where household_id = (select premium_house from t) and kind = 'badge'), 1, 'and its certificate');
select is((select count(*)::int from public.level_awards where household_id = (select premium_house from t)), 0, 'they do not count toward Charm School levels');

select * from finish();
rollback;

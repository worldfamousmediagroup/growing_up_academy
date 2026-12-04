-- Approving enough achievements awards the badge, and the level after it.
begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

insert into auth.users (id, email, raw_user_meta_data, aud, role)
values ('44444444-4444-4444-4444-444444444444', 'parent.c@example.test', '{"display_name":"Parent C"}', 'authenticated', 'authenticated');

create temporary table t as
select (select id from public.households where created_by = '44444444-4444-4444-4444-444444444444') as house,
       (select id from public.divisions where slug = 'junior') as junior,
       (select id from public.badges order by sort_order limit 1) as badge;

insert into public.consent_records (household_id, given_by, notice_version, method, signer_name)
select house, '44444444-4444-4444-4444-444444444444', 'test', 'email_plus', 'Parent C' from t;
insert into public.child_profiles (household_id, nickname, birth_year, division_id)
select house, 'Cara', 2018, junior from t;

-- Approve all but one achievement of the first badge.
insert into public.achievement_submissions (household_id, child_id, achievement_id, status, reviewed_by)
select t.house, c.id, a.id, 'approved', '44444444-4444-4444-4444-444444444444'
from t, public.child_profiles c, public.achievements a
where c.nickname = 'Cara' and a.badge_id = t.badge
  and a.number < (select max(number) from public.achievements where badge_id = t.badge);

select is((select count(*)::int from public.badge_awards w join public.child_profiles c on c.id = w.child_id where c.household_id = (select house from t)), 0, 'no badge before every required achievement is approved');

insert into public.achievement_submissions (household_id, child_id, achievement_id, status, reviewed_by)
select t.house, c.id, a.id, 'ready_for_review', null
from t, public.child_profiles c, public.achievements a
where c.nickname = 'Cara' and a.badge_id = t.badge
  and a.number = (select max(number) from public.achievements where badge_id = t.badge);
select is((select count(*)::int from public.badge_awards w join public.child_profiles c on c.id = w.child_id where c.household_id = (select house from t)), 0, 'a submission waiting for review does not award');

update public.achievement_submissions set status = 'approved', reviewed_by = '44444444-4444-4444-4444-444444444444'
where status = 'ready_for_review';
select is((select count(*)::int from public.badge_awards w join public.child_profiles c on c.id = w.child_id where c.household_id = (select house from t)), 1, 'the parent''s final approval awards the badge');

select * from finish();
rollback;

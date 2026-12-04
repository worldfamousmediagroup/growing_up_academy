-- Certificates are issued by the database with each badge and level; Gold opens graduation.
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('99999999-9999-9999-9999-999999999999', 'parent.h@example.test', '{"display_name":"Parent H"}', 'authenticated', 'authenticated'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'parent.i@example.test', '{"display_name":"Parent I"}', 'authenticated', 'authenticated');

create temporary table t as
select (select id from public.households where created_by = '99999999-9999-9999-9999-999999999999') as house,
       (select id from public.divisions where slug = 'junior') as junior;
grant select on t to anon, authenticated;
insert into public.consent_records (household_id, given_by, notice_version, method, signer_name)
select house, '99999999-9999-9999-9999-999999999999', 'test', 'email_plus', 'Parent H' from t;
insert into public.child_profiles (household_id, nickname, birth_year, division_id) select house, 'Hana', 2017, junior from t;

create temporary table tok (token text);
grant select, insert on tok to anon, authenticated;

-- Approve every challenge of the first badge.
insert into public.achievement_submissions (household_id, child_id, achievement_id, status, reviewed_by)
select t.house, c.id, a.id, 'approved', '99999999-9999-9999-9999-999999999999'
from t, public.child_profiles c, public.achievements a join public.badges b on b.id = a.badge_id
where c.nickname = 'Hana' and b.slug = 'manners';

select is((select count(*)::int from public.certificates where household_id = (select house from t) and kind = 'badge'), 1, 'earning a badge issues its certificate');
select is((select title from public.certificates where household_id = (select house from t) and kind = 'badge'), 'The Manners Badge', 'the certificate names the badge');
select ok((select serial ~ '^[0-9A-F]{10}$' from public.certificates where household_id = (select house from t) and kind = 'badge'), 'each certificate gets a serial number');

-- Approve everything else: Bronze, Silver, Gold and the diploma.
insert into public.achievement_submissions (household_id, child_id, achievement_id, status, reviewed_by)
select t.house, c.id, a.id, 'approved', '99999999-9999-9999-9999-999999999999'
from t, public.child_profiles c, public.achievements a join public.badges b on b.id = a.badge_id
join public.achievement_programs ap on ap.id = b.achievement_program_id
where c.nickname = 'Hana' and b.slug <> 'manners' and ap.slug = 'charm-school-handbook';

select is((select count(*)::int from public.certificates where household_id = (select house from t) and kind = 'badge'), 10, 'all ten badge certificates');
select is((select count(*)::int from public.certificates where household_id = (select house from t) and kind = 'level'), 3, 'Bronze, Silver and Gold certificates');
select is((select count(*)::int from public.certificates where household_id = (select house from t) and kind = 'academy'), 1, 'one Charm School Diploma');

set local role authenticated;
set local request.jwt.claims = '{"sub":"99999999-9999-9999-9999-999999999999","role":"authenticated"}';
insert into tok select public.child_session_open((select id from public.child_profiles where nickname = 'Hana'));
select is((select count(*)::int from public.certificates), 14, 'the parent sees their child''s certificates');
set local request.jwt.claims = '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}';
select is((select count(*)::int from public.certificates), 0, 'another family sees none');

reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select is((select public.child_graduation((select token from tok)) ->> 'graduated'), 'true', 'the child has graduated');
select is(jsonb_array_length(public.child_certificates((select token from tok))), 14, 'the child sees their certificates');

select * from finish();
rollback;

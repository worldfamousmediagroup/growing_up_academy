-- Money Masters: premium checks, the pretend-money simulator, and badges and
-- levels counted per program.
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'parent.j@example.test', '{"display_name":"Parent J"}', 'authenticated', 'authenticated'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'parent.k@example.test', '{"display_name":"Parent K"}', 'authenticated', 'authenticated');

create temporary table t as
select (select id from public.households where created_by = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') as free_house,
       (select id from public.households where created_by = 'cccccccc-cccc-cccc-cccc-cccccccccccc') as premium_house,
       (select id from public.divisions where slug = 'junior') as junior,
       (select a.id from public.achievements a join public.badges b on b.id = a.badge_id where b.slug = 'money-masters' and a.number = 1) as money_challenge,
       (select a.id from public.achievements a join public.badges b on b.id = a.badge_id where b.slug = 'manners' and a.number = 1) as charm_challenge,
       (select a.id from public.activities a join public.lessons l on l.id = a.lesson_id where l.slug = 'needs-and-wants' and a.sort_order = 1) as money_quiz;
grant select on t to anon, authenticated;

insert into public.subscriptions (household_id, plan_id, status)
select premium_house, (select id from public.plans where slug = 'premium'), 'active' from t;
insert into public.consent_records (household_id, given_by, notice_version, method, signer_name)
select free_house, 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'::uuid, 'test', 'email_plus'::public.consent_method, 'Parent J' from t
union all
select premium_house, 'cccccccc-cccc-cccc-cccc-cccccccccccc'::uuid, 'test', 'email_plus'::public.consent_method, 'Parent K' from t;
insert into public.child_profiles (household_id, nickname, birth_year, division_id)
select free_house, 'Jo', 2017, junior from t union all select premium_house, 'Kit', 2017, junior from t;

create temporary table tok (who text, token text);
grant select, insert on tok to anon, authenticated;
set local role authenticated;
set local request.jwt.claims = '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}';
insert into tok select 'jo', public.child_session_open((select id from public.child_profiles where nickname = 'Jo'));
set local request.jwt.claims = '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}';
insert into tok select 'kit', public.child_session_open((select id from public.child_profiles where nickname = 'Kit'));

reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';

-- A free family cannot use the premium program.
select ok(not public.child_money_save((select token from tok where who = 'jo'),
  '{"day":1,"unsorted":0,"spend":0,"save":0,"share":0,"earned":0,"given":0,"goal":null,"owned":[],"doneToday":[]}'),
  'a free family cannot save the simulator');
select ok(not public.child_start_achievement((select token from tok where who = 'jo'), (select money_challenge from t)),
  'a free family cannot start a Money Masters challenge');
select ok(not public.child_record_activity((select token from tok where who = 'jo'), (select money_quiz from t), true),
  'a free family cannot save a Money Masters quiz');
select ok(public.child_start_achievement((select token from tok where who = 'jo'), (select charm_challenge from t)),
  'a free family can still start a Charm School challenge');

-- A premium family can, within bounds.
select ok(public.child_money_save((select token from tok where who = 'kit'),
  '{"day":2,"unsorted":1,"spend":3,"save":7,"share":2,"earned":13,"given":0,"goal":"kite","owned":["stickers"],"doneToday":["feed-pet"]}'),
  'a premium child saves the simulator');
select is((select public.child_money_state((select token from tok where who = 'kit')) ->> 'save'), '7', 'the saved jars come back');
select is((select public.child_money_state((select token from tok where who = 'kit')) -> 'owned' ->> 0), 'stickers', 'owned items come back');
select ok(not public.child_money_save((select token from tok where who = 'kit'),
  '{"day":2,"unsorted":0,"spend":-5,"save":0,"share":0,"earned":0,"given":0,"goal":null,"owned":[],"doneToday":[]}'),
  'negative coins are refused');
select ok(not public.child_money_save((select token from tok where who = 'kit'),
  '{"day":2,"unsorted":0,"spend":0,"save":0,"share":0,"earned":0,"given":0,"goal":null,"owned":["<script>"],"doneToday":[]}'),
  'odd item names are refused');
select ok(not public.child_money_save((select token from tok where who = 'kit'), '{"day":"soon"}'), 'a broken save is refused');
select ok(not public.child_money_save(repeat('0', 64),
  '{"day":1,"unsorted":0,"spend":0,"save":0,"share":0,"earned":0,"given":0,"goal":null,"owned":[],"doneToday":[]}'),
  'an unknown token cannot save');
select is((select public.child_money_state((select token from tok where who = 'kit')) ->> 'save'), '7', 'a refused save changes nothing');
select ok(public.child_start_achievement((select token from tok where who = 'kit'), (select money_challenge from t)),
  'a premium child starts a Money Masters challenge');
select ok(public.child_record_activity((select token from tok where who = 'kit'), (select money_quiz from t), true),
  'a premium child saves a Money Masters quiz');

select is((select count(*)::int from public.money_sim), 0, 'nobody reads the jars without a child session or a parent sign-in');
select throws_ok($$ insert into public.money_sim (child_id, household_id) select id, household_id from public.child_profiles limit 1 $$,
  '42501', null, 'nobody writes the jars directly');

-- All ten Money Masters challenges: the badge, but no Charm School level.
reset role;
set local request.jwt.claims = '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}';
insert into public.achievement_submissions (household_id, child_id, achievement_id, status, reviewed_by)
select c.household_id, c.id, a.id, 'approved', 'cccccccc-cccc-cccc-cccc-cccccccccccc'
from public.child_profiles c, public.achievements a join public.badges b on b.id = a.badge_id
where c.nickname = 'Kit' and b.slug = 'money-masters'
on conflict (child_id, achievement_id) do update set status = 'approved', reviewed_by = excluded.reviewed_by;

select is((select count(*)::int from public.badge_awards w join public.badges b on b.id = w.badge_id
           where b.slug = 'money-masters' and w.household_id = (select premium_house from t)), 1, 'ten approved money challenges earn the Money Masters badge');
select is((select count(*)::int from public.level_awards where household_id = (select premium_house from t)), 0,
  'money challenges do not count toward Charm School levels');
select is((select public.child_graduation((select token from tok where who = 'kit')) ->> 'approved'), '0',
  'graduation counts only Charm School challenges');

set local role authenticated;
set local request.jwt.claims = '{"sub":"cccccccc-cccc-cccc-cccc-cccccccccccc","role":"authenticated"}';
select is((select save from public.money_sim), 7, 'the grown-up can see their child''s pretend jars');

select * from finish();
rollback;

-- Phase Two: reading progress and quiz results, saved only through the child session.
begin;
create extension if not exists pgtap with schema extensions;
select plan(12);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('77777777-7777-7777-7777-777777777777', 'parent.f@example.test', '{"display_name":"Parent F"}', 'authenticated', 'authenticated'),
  ('88888888-8888-8888-8888-888888888888', 'parent.g@example.test', '{"display_name":"Parent G"}', 'authenticated', 'authenticated');

create temporary table t as
select (select id from public.households where created_by = '77777777-7777-7777-7777-777777777777') as house_f,
       (select id from public.divisions where slug = 'junior') as junior,
       (select id from public.storybooks where slug = 'the-first-class') as book,
       (select id from public.storybooks where slug = 'a-seat-at-the-table') as other_book,
       (select id from public.activities where storybook_id is not null and status = 'published' order by sort_order limit 1) as quiz;
grant select on t to anon, authenticated;
insert into public.consent_records (household_id, given_by, notice_version, method, signer_name)
select house_f, '77777777-7777-7777-7777-777777777777', 'test', 'email_plus', 'Parent F' from t;
insert into public.child_profiles (household_id, nickname, birth_year, division_id) select house_f, 'Finn', 2018, junior from t;

create temporary table tok (token text);
grant select, insert on tok to anon, authenticated;
set local role authenticated;
set local request.jwt.claims = '{"sub":"77777777-7777-7777-7777-777777777777","role":"authenticated"}';
insert into tok select public.child_session_open((select id from public.child_profiles where nickname = 'Finn'));

reset role;
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select ok(public.child_save_reading((select token from tok), (select book from t), 5, 33, false), 'a child saves their page');
select ok(not public.child_save_reading((select token from tok), (select book from t), 40, 33, false), 'a page past the end is refused');
select ok(not public.child_save_reading(repeat('0', 64), (select book from t), 2, 33, false), 'an unknown token cannot save');
select is((select public.child_reading((select token from tok)) -> 0 ->> 'page_number'), '5', 'the saved page comes back');
select ok(public.child_save_reading((select token from tok), (select book from t), 33, 33, true), 'finishing the book is saved');
select ok(public.child_save_reading((select token from tok), (select book from t), 2, 33, false), 'reading it again is allowed');
select is((select public.child_reading((select token from tok)) -> 0 ->> 'finished'), 'true', 'a finished book stays finished');

select ok(public.child_record_activity((select token from tok), (select quiz from t), false), 'a wrong try is recorded');
select ok(public.child_record_activity((select token from tok), (select quiz from t), true), 'a retry is allowed');
select is((select public.child_activity_results((select token from tok)) -> 0 ->> 'attempts'), '2', 'both tries are counted');

-- Parents see their own child's progress; another parent sees nothing.
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"77777777-7777-7777-7777-777777777777","role":"authenticated"}';
select is((select count(*)::int from public.storybook_progress), 1, 'the parent sees their child''s reading');
set local request.jwt.claims = '{"sub":"88888888-8888-8888-8888-888888888888","role":"authenticated"}';
select is((select count(*)::int from public.storybook_progress) + (select count(*)::int from public.activity_results), 0, 'another family sees none of it');

select * from finish();
rollback;

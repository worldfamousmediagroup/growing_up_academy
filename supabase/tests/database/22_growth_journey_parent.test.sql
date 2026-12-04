-- My Growth Journey, parent side: Every Ability suggestions are stored with a
-- plan as a short list and stay inside the family.
begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a6666666-6666-6666-6666-666666666666', 'par.a@example.test', '{"display_name":"A"}', 'authenticated', 'authenticated'),
  ('b7777777-7777-7777-7777-777777777777', 'par.b@example.test', '{"display_name":"B"}', 'authenticated', 'authenticated');
create temporary table t as select
  (select id from public.households where created_by = 'a6666666-6666-6666-6666-666666666666') as house_a,
  (select id from public.divisions where slug = 'junior') as junior;
grant select on t to authenticated;
insert into public.consent_records (household_id, given_by, notice_version, method, signer_name)
  select house_a, 'a6666666-6666-6666-6666-666666666666'::uuid, 'test', 'email_plus'::public.consent_method, 'Parent A' from t;
insert into public.child_profiles (household_id, nickname, birth_year, division_id) select house_a, 'Cleo', 2017, junior from t;

set local role authenticated;
set local request.jwt.claims = '{"sub":"a6666666-6666-6666-6666-666666666666","role":"authenticated"}';
select lives_ok($$ insert into public.learning_plans (household_id, child_id, suggestions)
  select house_a, (select id from public.child_profiles where nickname = 'Cleo' and household_id = house_a),
    '[{"program":"understanding-my-feelings","name":"Understanding My Feelings","reason":"Matches your goals.","premium":true}]' from t $$,
  'a plan saves its Every Ability suggestions');
select throws_ok($$ insert into public.learning_plans (household_id, child_id, suggestions)
  select house_a, (select id from public.child_profiles where nickname = 'Cleo' and household_id = house_a), '{"not":"a list"}' from t $$,
  '23514', null, 'suggestions must be a list');

set local request.jwt.claims = '{"sub":"b7777777-7777-7777-7777-777777777777","role":"authenticated"}';
select is((select count(*)::int from public.learning_plans where suggestions <> '[]'::jsonb), 0, 'another family cannot see the suggestions');

select * from finish();
rollback;

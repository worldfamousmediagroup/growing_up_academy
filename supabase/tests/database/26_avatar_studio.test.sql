-- Avatar Studio: a child changes only their own avatar, only to preset parts,
-- and every hair style and accessory is open to every child.
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a8888888-8888-8888-8888-888888888888', 'avatar.a@example.test', '{"display_name":"A"}', 'authenticated', 'authenticated'),
  ('b9999999-9999-9999-9999-999999999999', 'avatar.b@example.test', '{"display_name":"B"}', 'authenticated', 'authenticated');
create temporary table t as select
  (select id from public.households where created_by = 'a8888888-8888-8888-8888-888888888888') as house,
  (select id from public.households where created_by = 'b9999999-9999-9999-9999-999999999999') as house_b,
  (select id from public.divisions where slug = 'junior') as junior;
grant select on t to anon, authenticated;
insert into public.consent_records (household_id, given_by, notice_version, method, signer_name)
  select house, 'a8888888-8888-8888-8888-888888888888'::uuid, 'test', 'email_plus'::public.consent_method, 'Parent A' from t union all
  select house_b, 'b9999999-9999-9999-9999-999999999999'::uuid, 'test', 'email_plus', 'Parent B' from t;
insert into public.child_profiles (household_id, nickname, birth_year, division_id)
  select house, 'Ari', 2017, junior from t union all
  select house_b, 'Bea', 2016, junior from t;
create temporary table kids as select
  (select c.id from public.child_profiles c, t where c.household_id = t.house and c.nickname = 'Ari') as ari,
  (select c.id from public.child_profiles c, t where c.household_id = t.house_b) as bea;
grant select on kids to anon, authenticated;

create temporary table tok (token text);
grant select, insert on tok to anon, authenticated;
set local role authenticated;
set local request.jwt.claims = '{"sub":"a8888888-8888-8888-8888-888888888888","role":"authenticated"}';
insert into tok select public.child_session_open((select ari from kids));
reset role;

create temporary table good as select
  '{"look":"boy","skin":"#7A4321","hair":"ponytail","hairColor":"#2B1B12","outfit":"#3D7DD8","accessory":"bow"}'::jsonb as a;
grant select on good to anon, authenticated;

select ok(public.avatar_is_valid((select a from good)), 'any hair style and accessory for any look');
select ok(not public.avatar_is_valid((select a from good) || '{"hair":"mohawk"}'), 'a made-up hair style is refused');
select ok(not public.avatar_is_valid((select a from good) || '{"photo":"x"}'), 'extra fields are refused');
select ok(not public.avatar_is_valid((select a from good) - 'skin'), 'a missing part is refused');
select ok(not public.avatar_is_valid((select a from good) || '{"skin":1}'), 'a number is refused');

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select ok(public.child_set_avatar((select token from tok), (select a from good)), 'the child saves a new look');
select ok(not public.child_set_avatar((select token from tok), (select a from good) || '{"hair":"mohawk"}'), 'a bad look is not saved');
select ok(not public.child_set_avatar('not-a-token', (select a from good)), 'no session, no change');
reset role;

select is(
  (select array[(select avatar from public.child_profiles where id = (select ari from kids)) = (select a from good),
                (select avatar from public.child_profiles where id = (select bea from kids)) = '{}'::jsonb]),
  array[true, true], 'only the signed-in child changed, not another family''s');

select * from finish();
rollback;

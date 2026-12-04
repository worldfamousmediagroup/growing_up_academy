-- Staff permissions: roles apply only after multi-factor sign-in, and each
-- role can do only its own job.
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('44444444-4444-4444-4444-444444444444', 'editor@example.test', '{"display_name":"Editor"}', 'authenticated', 'authenticated'),
  ('55555555-5555-5555-5555-555555555555', 'support@example.test', '{"display_name":"Support"}', 'authenticated', 'authenticated'),
  ('66666666-6666-6666-6666-666666666666', 'owner@example.test', '{"display_name":"Owner"}', 'authenticated', 'authenticated');
insert into public.staff_roles (user_id, role) values
  ('44444444-4444-4444-4444-444444444444', 'content_editor'),
  ('55555555-5555-5555-5555-555555555555', 'support'),
  ('66666666-6666-6666-6666-666666666666', 'owner');

set local role authenticated;

-- Editor without MFA
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","aal":"aal1"}';
select throws_ok($$ insert into public.programs (slug, name) values ('new-one', 'New') $$, '42501', null,
  'an editor without multi-factor sign-in cannot create a program');
select is((select count(*)::int from public.badges where status <> 'published'), 0, 'an editor without MFA cannot see draft badges');
select is(public.my_staff_roles(), '{content_editor}'::public.staff_role[], 'the app can still tell the editor needs MFA');

-- Editor with MFA
set local request.jwt.claims = '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated","aal":"aal2"}';
select lives_ok($$ insert into public.programs (slug, name) values ('new-one', 'New') $$, 'an editor with MFA can create a program');
select ok((select count(*) from public.badges) = 15, 'an editor with MFA sees every badge, drafts included');
update public.plans set max_children = 50;
select is((select max_children from public.plans where slug = 'family'), 5, 'an editor cannot change plan limits');

-- Support with MFA cannot edit curriculum
set local request.jwt.claims = '{"sub":"55555555-5555-5555-5555-555555555555","role":"authenticated","aal":"aal2"}';
select throws_ok($$ insert into public.programs (slug, name) values ('support-one', 'S') $$, '42501', null,
  'support staff cannot create curriculum');

-- Owner with MFA can read the audit log
set local request.jwt.claims = '{"sub":"66666666-6666-6666-6666-666666666666","role":"authenticated","aal":"aal2"}';
select lives_ok($$ select count(*) from public.audit_log $$, 'the owner can read the audit log');

select * from finish();
rollback;

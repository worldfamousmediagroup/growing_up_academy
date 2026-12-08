-- Animation Studio foundation: staff-only access, owner-only approvals and limits, no hand publishing.
begin;
create extension if not exists pgtap with schema extensions;
select plan(22);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('5d5d5d5d-0000-0000-0000-000000000001', 'studio.owner@example.test', '{"display_name":"Owner"}', 'authenticated', 'authenticated'),
  ('5d5d5d5d-0000-0000-0000-000000000002', 'studio.producer@example.test', '{"display_name":"Producer"}', 'authenticated', 'authenticated'),
  ('5d5d5d5d-0000-0000-0000-000000000003', 'studio.editor@example.test', '{"display_name":"Editor"}', 'authenticated', 'authenticated'),
  ('5d5d5d5d-0000-0000-0000-000000000004', 'studio.parent@example.test', '{"display_name":"Parent"}', 'authenticated', 'authenticated');
insert into public.staff_roles (user_id, role) values
  ('5d5d5d5d-0000-0000-0000-000000000001', 'owner'),
  ('5d5d5d5d-0000-0000-0000-000000000002', 'producer'),
  ('5d5d5d5d-0000-0000-0000-000000000003', 'content_editor');

select ok((select enabled from public.feature_flags where key = 'animation_studio'), 'the Studio switch exists and is on');
select is((select count(*)::int from public.studio_episodes e join public.studio_series s on s.id = e.series_id where s.slug = 'the-charm-crew'), 12, 'Season One has 12 proposed episodes');
select is((select monthly_cents from public.studio_budget_settings), 15000, 'the starting monthly cap is $150');

create temporary table ids as select (select id from public.studio_episodes where title = 'The Power of Sharing') as pilot,
  (select id from public.studio_series where slug = 'the-charm-crew') as series;
grant select on ids to authenticated;

-- A parent sees nothing.
set local role authenticated;
set local request.jwt.claims = '{"sub":"5d5d5d5d-0000-0000-0000-000000000004","role":"authenticated","aal":"aal2"}';
select is((select count(*)::int from public.studio_episodes), 0, 'a parent cannot see Studio episodes');
select is((select count(*)::int from public.studio_budget_settings), 0, 'a parent cannot see Studio limits');
select throws_ok($$ insert into public.studio_series (slug, title) values ('sneaky', 'Sneaky') $$, '42501', null, 'a parent cannot create a series');

-- A content editor is not on the production team.
set local request.jwt.claims = '{"sub":"5d5d5d5d-0000-0000-0000-000000000003","role":"authenticated","aal":"aal2"}';
select is((select count(*)::int from public.studio_episodes), 0, 'a content editor cannot see Studio episodes');

-- A producer without two-step sign-in sees nothing.
set local request.jwt.claims = '{"sub":"5d5d5d5d-0000-0000-0000-000000000002","role":"authenticated","aal":"aal1"}';
select is((select count(*)::int from public.studio_episodes), 0, 'a producer must finish two-step sign-in');

-- A producer in a two-step session works in the Studio.
set local request.jwt.claims = '{"sub":"5d5d5d5d-0000-0000-0000-000000000002","role":"authenticated","aal":"aal2"}';
select is((select count(*)::int from public.studio_episodes where title = 'The Power of Sharing'), 1, 'a producer sees the pilot');
select lives_ok($$ update public.studio_episodes set status = 'script_development' where id = (select pilot from ids) $$, 'a producer moves the pilot to Script Development');
select throws_ok($$ update public.studio_episodes set status = 'final_approval' where id = (select pilot from ids) $$, '42501', null, 'a producer cannot give final approval');
select throws_ok($$ update public.studio_episodes set status = 'published' where id = (select pilot from ids) $$, '42501', null, 'a producer cannot publish');
select lives_ok($$ insert into public.studio_assets (name, category) values ('Draft playground layout', 'environment') $$, 'a producer records an asset');
select lives_ok($$ insert into public.studio_cost_ledger (category, provider, amount_cents) values ('script', 'anthropic', 12) $$, 'a producer records a cost');
select is((select count(*)::int from public.studio_cost_ledger), 1, 'a producer sees the cost ledger');
update public.studio_cost_ledger set amount_cents = 0;
delete from public.studio_cost_ledger;
select is((select sum(amount_cents)::int from public.studio_cost_ledger), 12, 'a producer cannot change or delete recorded costs');
update public.studio_budget_settings set monthly_cents = 99999999;
select is((select monthly_cents from public.studio_budget_settings), 15000, 'a producer cannot raise the spending limit');
select is((select count(*)::int from public.audit_log), 0, 'a producer cannot read the audit log');

-- The owner gives final approval and sets limits, but cannot publish by hand either.
set local request.jwt.claims = '{"sub":"5d5d5d5d-0000-0000-0000-000000000001","role":"authenticated","aal":"aal2"}';
select lives_ok($$ update public.studio_episodes set status = 'final_approval' where id = (select pilot from ids) $$, 'the owner gives final approval');
select throws_ok($$ update public.studio_episodes set status = 'published' where id = (select pilot from ids) $$, '42501', null, 'even the owner publishes only through the Publishing Center');
select lives_ok($$ update public.studio_budget_settings set monthly_cents = 20000 $$, 'the owner changes the monthly limit');
select is((select monthly_cents from public.studio_budget_settings), 20000, 'the new limit is saved');

select * from finish();
rollback;

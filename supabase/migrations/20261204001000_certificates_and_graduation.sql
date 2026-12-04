-- Certificates and graduation.
--
-- A certificate is issued by the database whenever a badge or a level is
-- awarded, so nobody can print one that was not earned. Reaching the Gold
-- level ("Charm School Graduate") also issues the academy diploma and opens
-- the child's graduation ceremony.

alter table public.certificates add column serial text unique;
create unique index certificates_once on public.certificates (child_id, kind, reference_id);

create or replace function public.issue_certificate()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  the_title text;
  the_slug text;
begin
  if tg_table_name = 'badge_awards' then
    select b.name into the_title from public.badges b where b.id = new.badge_id;
    insert into public.certificates (child_id, household_id, kind, reference_id, title, serial)
    values (new.child_id, new.household_id, 'badge', new.badge_id, the_title, upper(encode(extensions.gen_random_bytes(5), 'hex')))
    on conflict do nothing;
  else
    select l.name || ' level: ' || l.title, l.slug into the_title, the_slug from public.levels l where l.id = new.level_id;
    insert into public.certificates (child_id, household_id, kind, reference_id, title, serial)
    values (new.child_id, new.household_id, 'level', new.level_id, the_title, upper(encode(extensions.gen_random_bytes(5), 'hex')))
    on conflict do nothing;
    if the_slug = 'gold' then
      insert into public.certificates (child_id, household_id, kind, reference_id, title, serial)
      values (new.child_id, new.household_id, 'academy', new.level_id, 'Charm School Diploma', upper(encode(extensions.gen_random_bytes(5), 'hex')))
      on conflict do nothing;
    end if;
  end if;
  return new;
end;
$$;

create trigger badge_awards_certificate after insert on public.badge_awards
  for each row execute function public.issue_certificate();
create trigger level_awards_certificate after insert on public.level_awards
  for each row execute function public.issue_certificate();

-- The child's own certificates.
create or replace function public.child_certificates(token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', x.id, 'kind', x.kind, 'title', x.title, 'issued_at', x.issued_at, 'serial', x.serial) order by x.issued_at), '[]'::jsonb)
  from public.child_session_child(token) c
  join public.certificates x on x.child_id = c.id;
$$;

-- How close the child is to graduating, and whether they have.
create or replace function public.child_graduation(token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'graduated', exists (select 1 from public.level_awards w join public.levels l on l.id = w.level_id where w.child_id = c.id and l.slug = 'gold'),
    'approved', (select count(*) from public.achievement_submissions s where s.child_id = c.id and s.status in ('approved', 'completed')),
    'needed', coalesce((select required_verified from public.levels where slug = 'gold' limit 1), 100),
    'badges', (select count(*) from public.badge_awards w where w.child_id = c.id),
    'badges_total', (select count(*) from public.badges b where public.is_live(b.status, b.publish_at)),
    'levels', coalesce((select jsonb_agg(l.slug order by l.sort_order) from public.level_awards w join public.levels l on l.id = w.level_id where w.child_id = c.id), '[]'::jsonb)
  )
  from public.child_session_child(token) c
  where c.id is not null;
$$;

do $$
declare fn text;
begin
  foreach fn in array array['child_certificates(text)', 'child_graduation(text)'] loop
    execute format('revoke all on function public.%s from public', fn);
    execute format('grant execute on function public.%s to anon, authenticated', fn);
  end loop;
end $$;

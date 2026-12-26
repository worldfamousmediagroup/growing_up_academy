-- Digital Library: illustrated editions, plan access, scheduled releases,
-- private book files and reading certificates.
--
-- A book keeps one row, one address and one QR code for life. Its pages belong
-- to numbered editions. Edition 1 is what was there before; a new edition stays
-- private to staff until a reviewer approves it, and then becomes the live one
-- at its release time. Taking it back returns the book to the edition before.

alter table public.storybooks
  add column age_min int not null default 7 check (age_min between 3 and 18),
  add column age_max int not null default 13 check (age_max between 3 and 18),
  add column related_programs text[] not null default '{}',
  add column discussion_questions text[] not null default '{}',
  add column home_practice text not null default '';

alter table public.storybook_pages add column edition int not null default 1 check (edition >= 1);
alter table public.storybook_pages drop constraint storybook_pages_storybook_id_page_number_key;
alter table public.storybook_pages add constraint storybook_pages_once unique (storybook_id, edition, page_number);

alter table public.activities add column edition int not null default 1 check (edition >= 1);

create table public.storybook_editions (
  storybook_id uuid not null references public.storybooks (id) on delete cascade,
  number int not null check (number >= 1),
  -- Files live in the private "books" bucket under <book slug>/<edition>/<name>.
  cover_file text check (cover_file ~ '^[a-z0-9][a-z0-9-]*\.(webp|jpg|png)$'),
  cover_alt text not null default '',
  -- The shelf's words for this edition; empty keeps the book's own summary.
  summary text not null default '',
  -- Who may read all of it: everyone, plans with premium programs, or family plans.
  access text not null default 'premium' check (access in ('free', 'premium', 'family')),
  -- Pages anyone may read when the family's plan does not open the whole book.
  preview_pages int not null default 0 check (preview_pages between 0 and 40),
  approved_at timestamptz,
  approved_by uuid references auth.users (id) on delete set null,
  publish_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (storybook_id, number),
  check ((approved_at is null) = (publish_at is null))
);
create trigger storybook_editions_touch before update on public.storybook_editions
  for each row execute function public.touch_updated_at();

alter table public.storybook_progress
  add column edition int not null default 1,
  add column finished_edition int;
update public.storybook_progress set finished_edition = 1 where finished_at is not null;

alter table public.certificates drop constraint certificates_kind_check;
alter table public.certificates add constraint certificates_kind_check check (kind in ('badge', 'level', 'program', 'academy', 'book'));

-- ---------------------------------------------------------------------------
-- Which edition is live, and who may read it
-- ---------------------------------------------------------------------------
create or replace function public.storybook_live_edition(book uuid)
returns int language sql stable security definer set search_path = '' as $$
  select coalesce((
    select max(e.number) from public.storybook_editions e
    where e.storybook_id = book and e.publish_at <= now()), 1);
$$;

-- 'full', 'preview' or 'locked'. A null household is a visitor without an account.
create or replace function public.storybook_access(book uuid, household uuid)
returns text language sql stable security definer set search_path = '' as $$
  select case
    when e.number is null or e.access = 'free' then 'full'
    when household is not null and public.household_has_entitlement(household,
      case e.access when 'family' then 'family_dashboard' else 'premium_programs' end) then 'full'
    when e.preview_pages > 0 then 'preview'
    else 'locked' end
  from (select public.storybook_live_edition(book) as live) l
  left join public.storybook_editions e on e.storybook_id = book and e.number = l.live;
$$;

-- Internal: the household behind a child session or a signed-in parent.
create or replace function public.reader_household(token text)
returns uuid language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select c.household_id from public.child_session_child(token) c),
    (select m.household_id from public.household_members m where m.user_id = (select auth.uid()) limit 1));
$$;

-- Every live book with what a shelf needs, and nothing from inside the pages.
create or replace function public.library_books()
returns table (
  id uuid, slug text, series text, book_number int, title text, subtitle text, summary text, objectives text[],
  is_sample boolean, age_min int, age_max int, program_slug text, related_programs text[], edition int,
  cover_file text, cover_alt text, access text, preview_pages int, page_count int, activity_count int, released_at timestamptz, amazon_url text)
language sql stable security definer set search_path = '' as $$
  select b.id, b.slug, b.series, b.book_number, b.title, b.subtitle, coalesce(nullif(e.summary, ''), b.summary), b.objectives,
    b.is_sample and e.number is null, b.age_min, b.age_max, p.slug, b.related_programs, l.live,
    e.cover_file, coalesce(e.cover_alt, ''), coalesce(e.access, 'free'), coalesce(e.preview_pages, 0),
    (select count(*)::int from public.storybook_pages g where g.storybook_id = b.id and g.edition = l.live),
    (select count(*)::int from public.activities a where a.storybook_id = b.id and a.edition = l.live and public.is_live(a.status, a.publish_at)),
    e.publish_at, b.amazon_url
  from public.storybooks b
  cross join lateral (select public.storybook_live_edition(b.id) as live) l
  left join public.storybook_editions e on e.storybook_id = b.id and e.number = l.live
  left join public.programs p on p.id = b.program_id
  where public.is_live(b.status, b.publish_at)
  order by b.book_number nulls last, b.title;
$$;

-- The pages this family may read. Locked pages are never sent.
create or replace function public.read_storybook(book_slug text, token text default null)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'access', x.access,
    'edition', l.live,
    'page_count', (select count(*) from public.storybook_pages g where g.storybook_id = b.id and g.edition = l.live),
    'audio', coalesce((select jsonb_agg(substring(o.name from '[^/]+$')) from storage.objects o
      where o.bucket_id = 'books' and o.name like b.slug || '/' || l.live || '/page-%.mp3' and x.access = 'full'), '[]'::jsonb),
    'pages', coalesce((select jsonb_agg(jsonb_build_object('page_number', g.page_number, 'layout', g.layout, 'content', g.content) order by g.page_number)
      from public.storybook_pages g
      where g.storybook_id = b.id and g.edition = l.live
        and (x.access = 'full' or (x.access = 'preview' and g.page_number <= e.preview_pages))), '[]'::jsonb))
  from public.storybooks b
  cross join lateral (select public.storybook_live_edition(b.id) as live) l
  cross join lateral (select public.storybook_access(b.id, public.reader_household(token)) as access) x
  left join public.storybook_editions e on e.storybook_id = b.id and e.number = l.live
  where b.slug = book_slug and public.is_live(b.status, b.publish_at);
$$;

-- May this reader open this file? Covers and activity pictures of a live book
-- are open to everyone (the printed book's companion page needs no account);
-- page pictures and narration follow the page; downloads need the whole book
-- and a signed-in parent.
create or replace function public.storybook_file_allowed(book_slug text, wanted_edition int, file text, token text default null)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.storybooks b
    cross join lateral (select public.storybook_access(b.id, public.reader_household(token)) as access) x
    left join public.storybook_editions e on e.storybook_id = b.id and e.number = wanted_edition
    where b.slug = book_slug and public.is_live(b.status, b.publish_at) and wanted_edition = public.storybook_live_edition(b.id)
      and (
        file = e.cover_file
        or exists (select 1 from public.activities a
          where a.storybook_id = b.id and a.edition = wanted_edition
            and (a.config -> 'picture' ->> 'file' = file
              or jsonb_path_exists(a.config, '$.options[*].picture.file ? (@ == $f)', jsonb_build_object('f', file))
              or jsonb_path_exists(a.config, '$.pictures[*].file ? (@ == $f)', jsonb_build_object('f', file))))
        or exists (select 1 from public.storybook_pages g
          where g.storybook_id = b.id and g.edition = wanted_edition
            and (g.content -> 'picture' ->> 'file' = file or file = 'page-' || lpad(g.page_number::text, 2, '0') || '.mp3')
            and (x.access = 'full' or (x.access = 'preview' and g.page_number <= e.preview_pages)))
        or (file in ('book.pdf', 'book.epub') and x.access = 'full'
          and exists (select 1 from public.household_members m where m.user_id = (select auth.uid())))
      ));
$$;

-- ---------------------------------------------------------------------------
-- Row-level security: drafts and locked pages stay private
-- ---------------------------------------------------------------------------
alter table public.storybook_editions enable row level security;
create policy storybook_editions_staff_read on public.storybook_editions for select to authenticated using (public.is_staff());
revoke insert, update, delete on public.storybook_editions from anon, authenticated;
revoke all on public.storybook_editions from anon;

drop policy storybook_pages_read on public.storybook_pages;
create policy storybook_pages_read on public.storybook_pages for select to anon, authenticated
  using (public.is_staff() or (
    edition = public.storybook_live_edition(storybook_id)
    and public.storybook_access(storybook_id, null) = 'full'
    and exists (select 1 from public.storybooks b where b.id = storybook_id and public.is_live(b.status, b.publish_at))));

-- An editor changes drafts; a page children can already read is changed by a reviewer.
drop policy storybook_pages_write on public.storybook_pages;
create policy storybook_pages_write on public.storybook_pages for all to authenticated
  using (public.has_staff_role('{content_reviewer}') or (public.has_staff_role('{content_editor}') and edition > public.storybook_live_edition(storybook_id)))
  with check (public.has_staff_role('{content_reviewer}') or (public.has_staff_role('{content_editor}') and edition > public.storybook_live_edition(storybook_id)));

drop policy activities_read on public.activities;
create policy activities_read on public.activities for select to anon, authenticated
  using (public.is_staff() or (public.is_live(status, publish_at)
    and (storybook_id is null or edition = public.storybook_live_edition(storybook_id))));

-- Pictures, narration and downloads: private, 25 MB a file.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('books', 'books', false, 26214400, array['image/webp', 'image/jpeg', 'image/png', 'audio/mpeg', 'application/pdf', 'application/epub+zip'])
on conflict (id) do nothing;

-- "<slug>/<edition>/<name>": may this member of staff change that file?
create or replace function public.can_edit_book_file(path text)
returns boolean language sql stable security definer set search_path = '' as $$
  select path ~ '^[a-z0-9-]+/[0-9]{1,4}/[a-z0-9][a-z0-9-]*\.(webp|jpg|png|mp3|pdf|epub)$'
    and exists (select 1 from public.storybooks b
      where b.slug = split_part(path, '/', 1)
        and (public.has_staff_role('{content_reviewer}')
          or (public.has_staff_role('{content_editor}') and split_part(path, '/', 2)::int > public.storybook_live_edition(b.id))));
$$;
create policy books_staff_read on storage.objects for select to authenticated using (bucket_id = 'books' and public.is_staff());
create policy books_staff_add on storage.objects for insert to authenticated with check (bucket_id = 'books' and public.can_edit_book_file(name));
create policy books_staff_replace on storage.objects for update to authenticated
  using (bucket_id = 'books' and public.can_edit_book_file(name)) with check (bucket_id = 'books' and public.can_edit_book_file(name));

-- ---------------------------------------------------------------------------
-- Reading progress and the reading certificate
-- ---------------------------------------------------------------------------
create or replace function public.child_save_reading(token text, book uuid, page int, total int, finished boolean)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c public.child_profiles;
  live int;
  pages int;
  allowed text;
begin
  c := public.child_session_child(token);
  if c.id is null then return false; end if;
  if not exists (select 1 from public.storybooks b where b.id = book and public.is_live(b.status, b.publish_at)) then
    return false;
  end if;
  live := public.storybook_live_edition(book);
  allowed := public.storybook_access(book, c.household_id);
  if allowed = 'locked' then return false; end if;
  select count(*) into pages from public.storybook_pages g where g.storybook_id = book and g.edition = live;
  if page < 1 or total < 1 or page > total or total > 500 then return false; end if;
  -- An illustrated edition is finished only on its real last page.
  if live > 1 and total <> pages then return false; end if;
  if allowed = 'preview' and page > (select e.preview_pages from public.storybook_editions e where e.storybook_id = book and e.number = live) then return false; end if;
  finished := finished and (live = 1 or page = pages);
  insert into public.storybook_progress (child_id, storybook_id, household_id, page_number, pages_total, finished_at, edition, finished_edition)
  values (c.id, book, c.household_id, page, total, case when finished then now() end, live, case when finished then live end)
  on conflict (child_id, storybook_id) do update
    set page_number = excluded.page_number,
        pages_total = excluded.pages_total,
        edition = excluded.edition,
        finished_at = coalesce(public.storybook_progress.finished_at, excluded.finished_at),
        finished_edition = coalesce(excluded.finished_edition, public.storybook_progress.finished_edition),
        updated_at = now();
  return true;
end;
$$;

-- A saved place in an older edition does not fit the new one, so it starts at page 1.
create or replace function public.child_reading(token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'storybook_id', p.storybook_id,
    'page_number', case when p.edition = public.storybook_live_edition(p.storybook_id) then p.page_number else 1 end,
    'pages_total', p.pages_total,
    'finished', p.finished_at is not null,
    'finished_this_edition', coalesce(p.finished_edition = public.storybook_live_edition(p.storybook_id), false),
    'updated_at', p.updated_at)), '[]'::jsonb)
  from public.child_session_child(token) c
  join public.storybook_progress p on p.child_id = c.id;
$$;

-- What this child may read of each live book.
create or replace function public.child_library(token text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', b.id, 'access', public.storybook_access(b.id, c.household_id))), '[]'::jsonb)
  from public.child_session_child(token) c
  join public.storybooks b on public.is_live(b.status, b.publish_at);
$$;

-- The certificate says what was really done: every page reached and every
-- activity tried, in an approved illustrated edition. It never claims mastery.
create or replace function public.issue_book_certificate()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  book uuid;
  live int;
begin
  if tg_table_name = 'storybook_progress' then book := new.storybook_id;
  else select a.storybook_id into book from public.activities a where a.id = new.activity_id;
  end if;
  if book is null then return new; end if;
  live := public.storybook_live_edition(book);
  if live > 1
    and exists (select 1 from public.storybook_progress p where p.child_id = new.child_id and p.storybook_id = book and p.finished_edition = live)
    and exists (select 1 from public.activities a where a.storybook_id = book and a.edition = live)
    and not exists (
      select 1 from public.activities a
      where a.storybook_id = book and a.edition = live
        and not exists (select 1 from public.activity_results r where r.child_id = new.child_id and r.activity_id = a.id))
  then
    insert into public.certificates (child_id, household_id, kind, reference_id, title, serial)
    select new.child_id, new.household_id, 'book', book, b.title, upper(encode(extensions.gen_random_bytes(5), 'hex'))
    from public.storybooks b where b.id = book
    on conflict do nothing;
  end if;
  return new;
end;
$$;
create trigger storybook_progress_certificate after insert or update on public.storybook_progress
  for each row execute function public.issue_book_certificate();
create trigger activity_results_certificate after insert on public.activity_results
  for each row execute function public.issue_book_certificate();

-- ---------------------------------------------------------------------------
-- Manage Books: load, approve, schedule, take back
-- ---------------------------------------------------------------------------

-- Loads a finished book as a new draft edition, or replaces the current draft.
-- Internal: the seed file and storybook_import() call it.
create or replace function public.storybook_load_edition(pkg jsonb)
returns int language plpgsql security definer set search_path = '' as $$
declare
  book public.storybooks;
  target int;
begin
  select * into book from public.storybooks where slug = pkg ->> 'slug';
  if book.id is null then
    insert into public.storybooks (slug, book_number, title, subtitle, summary, status)
    values (pkg ->> 'slug', (pkg ->> 'number')::int, pkg ->> 'title', coalesce(pkg ->> 'subtitle', ''), coalesce(pkg ->> 'summary', ''), 'draft')
    returning * into book;
  end if;
  select number into target from public.storybook_editions where storybook_id = book.id and approved_at is null order by number desc limit 1;
  if target is null then
    select greatest(
      coalesce((select max(edition) from public.storybook_pages where storybook_id = book.id), 1),
      coalesce((select max(number) from public.storybook_editions where storybook_id = book.id), 1)) + 1 into target;
  end if;
  delete from public.storybook_pages where storybook_id = book.id and edition = target;
  delete from public.activities where storybook_id = book.id and edition = target;
  insert into public.storybook_editions (storybook_id, number, cover_file, cover_alt, summary)
  values (book.id, target, pkg -> 'cover' ->> 'file', coalesce(pkg -> 'cover' ->> 'alt', ''), coalesce(pkg ->> 'summary', ''))
  on conflict (storybook_id, number) do update set cover_file = excluded.cover_file, cover_alt = excluded.cover_alt, summary = excluded.summary;
  insert into public.storybook_pages (storybook_id, edition, page_number, layout, content)
  select book.id, target, p.n, coalesce(p.page ->> 'layout', 'story'), p.page - 'layout'
  from jsonb_array_elements(pkg -> 'pages') with ordinality as p (page, n);
  insert into public.activities (storybook_id, edition, type, title, prompt, config, sort_order, status)
  select book.id, target, (a.item ->> 'type')::public.activity_type, a.item ->> 'title', a.item ->> 'prompt', a.item -> 'config', a.n, 'draft'
  from jsonb_array_elements(coalesce(pkg -> 'activities', '[]'::jsonb)) with ordinality as a (item, n);
  -- Words for the shelf and for parents carry no story text, so they apply right away.
  update public.storybooks set
    age_min = coalesce((pkg -> 'ages' ->> 0)::int, age_min),
    age_max = coalesce((pkg -> 'ages' ->> 1)::int, age_max),
    program_id = coalesce((select p.id from public.programs p where p.slug = pkg ->> 'program'), program_id),
    related_programs = coalesce((select array_agg(value) from jsonb_array_elements_text(pkg -> 'related_programs')), related_programs),
    objectives = coalesce((select array_agg(value) from jsonb_array_elements_text(pkg -> 'objectives')), objectives),
    discussion_questions = coalesce((select array_agg(value) from jsonb_array_elements_text(pkg -> 'discussion_questions')), discussion_questions),
    home_practice = coalesce(pkg ->> 'home_practice', home_practice)
  where id = book.id;
  return target;
end;
$$;
revoke all on function public.storybook_load_edition(jsonb) from public, anon, authenticated;

create or replace function public.storybook_import(pkg jsonb)
returns int language plpgsql security definer set search_path = '' as $$
declare
  made int;
begin
  if not public.has_staff_role('{content_editor}') then raise exception 'not allowed' using errcode = '42501'; end if;
  made := public.storybook_load_edition(pkg);
  perform public.log_audit('storybook.loaded', 'storybook', pkg ->> 'slug', jsonb_build_object('edition', made));
  return made;
end;
$$;

-- The pictures an edition needs that have not been uploaded.
create or replace function public.storybook_missing_files(book uuid, wanted_edition int)
returns text[] language sql stable security definer set search_path = '' as $$
  with wanted as (
    select e.cover_file as file from public.storybook_editions e where e.storybook_id = book and e.number = wanted_edition
    union select g.content -> 'picture' ->> 'file' from public.storybook_pages g where g.storybook_id = book and g.edition = wanted_edition
    union select f #>> '{}' from public.activities a, jsonb_path_query(a.config, '$.**.file') f where a.storybook_id = book and a.edition = wanted_edition
  )
  select coalesce(array_agg(distinct w.file order by w.file), '{}') from wanted w
  where w.file is not null and public.is_staff() and not exists (
    select 1 from storage.objects o, public.storybooks b
    where b.id = book and o.bucket_id = 'books' and o.name = b.slug || '/' || wanted_edition || '/' || w.file);
$$;

-- A reviewer approves an edition. It opens at release_at (now, when empty).
create or replace function public.storybook_publish(book uuid, wanted_edition int, new_access text, new_preview int, release_at timestamptz default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  opens timestamptz := greatest(coalesce(release_at, now()), now());
begin
  if not public.has_staff_role('{content_reviewer}') then raise exception 'not allowed' using errcode = '42501'; end if;
  if not exists (select 1 from public.storybook_pages where storybook_id = book and edition = wanted_edition) then
    raise exception 'This edition has no pages.';
  end if;
  if cardinality(public.storybook_missing_files(book, wanted_edition)) > 0 then
    raise exception 'Some pictures have not been uploaded yet.';
  end if;
  update public.storybook_editions
    set access = new_access, preview_pages = new_preview, approved_at = now(), approved_by = (select auth.uid()), publish_at = opens
    where storybook_id = book and number = wanted_edition;
  if not found then raise exception 'There is no such edition.'; end if;
  update public.activities set status = 'scheduled', publish_at = opens where storybook_id = book and edition = wanted_edition;
  -- A brand new book opens with its first edition; one that is already live just changes edition.
  update public.storybooks set status = 'scheduled', publish_at = opens where id = book and not public.is_live(status, publish_at);
  perform public.log_audit('storybook.published', 'storybook', book::text, jsonb_build_object('edition', wanted_edition, 'access', new_access, 'opens', opens));
end;
$$;

-- Takes an edition off the shelf. Children's progress and certificates stay.
create or replace function public.storybook_unpublish(book uuid, wanted_edition int)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_staff_role('{content_reviewer}') then raise exception 'not allowed' using errcode = '42501'; end if;
  update public.storybook_editions set approved_at = null, approved_by = null, publish_at = null where storybook_id = book and number = wanted_edition;
  update public.activities set status = 'draft', publish_at = null where storybook_id = book and edition = wanted_edition;
  if not exists (select 1 from public.storybook_pages g where g.storybook_id = book and g.edition = public.storybook_live_edition(book)) then
    update public.storybooks set status = 'draft', publish_at = null where id = book;
  end if;
  perform public.log_audit('storybook.unpublished', 'storybook', book::text, jsonb_build_object('edition', wanted_edition));
end;
$$;

create or replace function public.storybook_set_access(book uuid, wanted_edition int, new_access text, new_preview int)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.has_staff_role('{content_reviewer}') then raise exception 'not allowed' using errcode = '42501'; end if;
  update public.storybook_editions set access = new_access, preview_pages = new_preview where storybook_id = book and number = wanted_edition;
  perform public.log_audit('storybook.access', 'storybook', book::text, jsonb_build_object('edition', wanted_edition, 'access', new_access, 'preview_pages', new_preview));
end;
$$;

-- Which live editions have a PDF or EPUB. The file route still checks the plan.
create or replace function public.storybook_downloads()
returns table (slug text, edition int, file text)
language sql stable security definer set search_path = '' as $$
  select b.slug, public.storybook_live_edition(b.id), f.file
  from public.storybooks b cross join (values ('book.pdf'), ('book.epub')) as f (file)
  where public.is_live(b.status, b.publish_at)
    and exists (select 1 from storage.objects o where o.bucket_id = 'books' and o.name = b.slug || '/' || public.storybook_live_edition(b.id) || '/' || f.file);
$$;

-- Counts only, never a family's details.
create or replace function public.storybook_stats()
returns table (storybook_id uuid, readers int, finished int, certificates int)
language sql stable security definer set search_path = '' as $$
  select b.id,
    (select count(*)::int from public.storybook_progress p where p.storybook_id = b.id),
    (select count(*)::int from public.storybook_progress p where p.storybook_id = b.id and p.finished_at is not null),
    (select count(*)::int from public.certificates c where c.kind = 'book' and c.reference_id = b.id)
  from public.storybooks b where public.is_staff();
$$;

do $$
declare fn text;
begin
  foreach fn in array array[
    'library_books()', 'read_storybook(text,text)', 'storybook_file_allowed(text,int,text,text)', 'child_library(text)',
    'storybook_live_edition(uuid)', 'storybook_access(uuid,uuid)'
  ] loop
    execute format('revoke all on function public.%s from public', fn);
    execute format('grant execute on function public.%s to anon, authenticated', fn);
  end loop;
  foreach fn in array array[
    'can_edit_book_file(text)', 'storybook_import(jsonb)', 'storybook_missing_files(uuid,int)',
    'storybook_publish(uuid,int,text,int,timestamptz)', 'storybook_unpublish(uuid,int)', 'storybook_set_access(uuid,int,text,int)', 'storybook_stats()', 'storybook_downloads()'
  ] loop
    execute format('revoke all on function public.%s from public, anon', fn);
    execute format('grant execute on function public.%s to authenticated', fn);
  end loop;
  foreach fn in array array['reader_household(text)', 'issue_book_certificate()'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', fn);
  end loop;
end $$;

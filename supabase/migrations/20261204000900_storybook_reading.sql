-- Phase Two: reading progress, book quizzes and activity results.
--
-- Book quizzes are activities that belong to a storybook instead of a lesson.
-- A child's reading position and quiz results are saved through the child
-- session functions, like lesson progress. Parents can read them.

alter table public.activities add column storybook_id uuid references public.storybooks (id) on delete cascade;
alter table public.activities add column is_sample boolean not null default false;
create index activities_storybook_idx on public.activities (storybook_id);

alter table public.achievements add column is_sample boolean not null default false;

create table public.storybook_progress (
  child_id uuid not null references public.child_profiles (id) on delete cascade,
  storybook_id uuid not null references public.storybooks (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  page_number int not null default 1 check (page_number >= 1),
  pages_total int not null default 1 check (pages_total >= 1),
  finished_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (child_id, storybook_id)
);
create index storybook_progress_household_idx on public.storybook_progress (household_id);

create table public.activity_results (
  child_id uuid not null references public.child_profiles (id) on delete cascade,
  activity_id uuid not null references public.activities (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  attempts int not null default 1 check (attempts >= 1),
  solved boolean not null default false,
  first_try boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (child_id, activity_id)
);
create index activity_results_household_idx on public.activity_results (household_id);

alter table public.storybook_progress enable row level security;
alter table public.activity_results enable row level security;

-- Parents read their own family's rows. Writes come only from the child functions.
create policy storybook_progress_select on public.storybook_progress for select to authenticated
  using (public.is_household_member(household_id) or public.has_staff_role('{support}'));
create policy activity_results_select on public.activity_results for select to authenticated
  using (public.is_household_member(household_id) or public.has_staff_role('{support}'));
revoke insert, update, delete on public.storybook_progress, public.activity_results from anon, authenticated;

-- Saves where the child is in a live book. The page only moves forward in
-- "finished": once finished, a book stays finished.
create or replace function public.child_save_reading(token text, book uuid, page int, total int, finished boolean)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c public.child_profiles;
begin
  c := public.child_session_child(token);
  if c.id is null then return false; end if;
  if not exists (select 1 from public.storybooks b where b.id = book and public.is_live(b.status, b.publish_at)) then
    return false;
  end if;
  if page < 1 or total < 1 or page > total or total > 500 then return false; end if;
  insert into public.storybook_progress (child_id, storybook_id, household_id, page_number, pages_total, finished_at)
  values (c.id, book, c.household_id, page, total, case when finished then now() end)
  on conflict (child_id, storybook_id) do update
    set page_number = excluded.page_number,
        pages_total = excluded.pages_total,
        finished_at = coalesce(public.storybook_progress.finished_at, excluded.finished_at),
        updated_at = now();
  return true;
end;
$$;

create or replace function public.child_reading(token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'storybook_id', p.storybook_id, 'page_number', p.page_number, 'pages_total', p.pages_total,
    'finished', p.finished_at is not null)), '[]'::jsonb)
  from public.child_session_child(token) c
  join public.storybook_progress p on p.child_id = c.id;
$$;

-- Records one try at a live activity. Retrying is always allowed and never
-- erases a solved result.
create or replace function public.child_record_activity(token text, activity uuid, solved boolean)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c public.child_profiles;
begin
  c := public.child_session_child(token);
  if c.id is null then return false; end if;
  if not exists (select 1 from public.activities a where a.id = activity and public.is_live(a.status, a.publish_at)) then
    return false;
  end if;
  insert into public.activity_results (child_id, activity_id, household_id, attempts, solved, first_try)
  values (c.id, activity, c.household_id, 1, solved, solved)
  on conflict (child_id, activity_id) do update
    set attempts = public.activity_results.attempts + 1,
        solved = public.activity_results.solved or excluded.solved,
        updated_at = now();
  return true;
end;
$$;

create or replace function public.child_activity_results(token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('activity_id', r.activity_id, 'solved', r.solved, 'attempts', r.attempts)), '[]'::jsonb)
  from public.child_session_child(token) c
  join public.activity_results r on r.child_id = c.id;
$$;

do $$
declare fn text;
begin
  foreach fn in array array[
    'child_save_reading(text,uuid,int,int,boolean)', 'child_reading(text)',
    'child_record_activity(text,uuid,boolean)', 'child_activity_results(text)'
  ] loop
    execute format('revoke all on function public.%s from public', fn);
    execute format('grant execute on function public.%s to anon, authenticated', fn);
  end loop;
end $$;

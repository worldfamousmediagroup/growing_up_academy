-- Every Ability, Phase Two (approved plan, 2026-12-04): the first three
-- courses, visual routines, First–Then boards, social stories picked by a
-- grown-up, and how a challenge was done.
--
-- As in Phase One, nothing here records why a child needs support, only what
-- helps. Routines are household data: adults in the household manage them and
-- the child's device reads and ticks them only through its session token.

-- ---------------------------------------------------------------------------
-- Free first lessons. The first lesson of each Every Ability course is open on
-- every plan (approved recommendation); the rest follow the program's premium rule.
-- ---------------------------------------------------------------------------
alter table public.lessons add column free_preview boolean not null default false;

-- True when a premium program blocks this lesson for this household.
create or replace function public.lesson_blocked_for(lesson uuid, household uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select p.requires_premium and not l.free_preview
    from public.lessons l
    join public.courses co on co.id = l.course_id
    join public.programs p on p.id = co.program_id
    where l.id = lesson), false)
    and not public.household_has_entitlement(household, 'premium_programs');
$$;
revoke all on function public.lesson_blocked_for(uuid, uuid) from public, anon, authenticated;

create or replace function public.child_mark_lesson(token text, lesson uuid, finished boolean)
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
  perform 1
  from public.lessons l
  join public.courses co on co.id = l.course_id
  join public.programs p on p.id = co.program_id
  where l.id = lesson and public.is_live(l.status, l.publish_at) and public.is_live(p.status, p.publish_at);
  if not found then return false; end if;
  if public.lesson_blocked_for(lesson, c.household_id) then return false; end if;
  insert into public.lesson_progress (child_id, lesson_id, household_id, status, completed_at)
  values (c.id, lesson, c.household_id, case when finished then 'completed' else 'started' end, case when finished then now() end)
  on conflict (child_id, lesson_id) do update
    set status = case when excluded.status = 'completed' or public.lesson_progress.status = 'completed' then 'completed' else 'started' end,
        completed_at = coalesce(public.lesson_progress.completed_at, excluded.completed_at);
  return true;
end;
$$;

create or replace function public.child_record_activity(token text, activity uuid, solved boolean)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c public.child_profiles;
  the_program uuid;
  the_lesson uuid;
begin
  c := public.child_session_child(token);
  if c.id is null then return false; end if;
  select coalesce(co.program_id, sb.program_id), l.id into the_program, the_lesson
    from public.activities a
    left join public.lessons l on l.id = a.lesson_id
    left join public.courses co on co.id = l.course_id
    left join public.storybooks sb on sb.id = a.storybook_id
    where a.id = activity and public.is_live(a.status, a.publish_at);
  if not found then return false; end if;
  if the_lesson is not null then
    if public.lesson_blocked_for(the_lesson, c.household_id) then return false; end if;
  elsif public.program_blocked_for(the_program, c.household_id) then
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

-- ---------------------------------------------------------------------------
-- How a challenge was done. Chosen by the grown-up when approving. Every
-- choice earns exactly the same badge; this is only a note for the family.
-- ---------------------------------------------------------------------------
alter table public.achievement_submissions add column how_done text[] not null default '{}'
  check (how_done <@ array['independently', 'visual_support', 'verbal_support', 'assistive_technology', 'caregiver_help', 'other_support']::text[]);

-- ---------------------------------------------------------------------------
-- Visual routines and First–Then boards
-- ---------------------------------------------------------------------------
create table public.routines (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  child_id uuid not null references public.child_profiles (id) on delete cascade,
  kind text not null default 'routine' check (kind in ('routine', 'first_then')),
  title text not null check (char_length(title) between 1 and 60),
  -- [{ "icon": "🪥", "label": "Brush teeth", "note": "optional extra words" }]
  steps jsonb not null check (
    jsonb_typeof(steps) = 'array' and jsonb_array_length(steps) between 1 and 12
    and octet_length(steps::text) <= 6000),
  template text check (template ~ '^[a-z0-9-]{1,40}$'),
  read_aloud boolean not null default true,
  -- Optional, gentle: a minutes figure shown as a picture, never a countdown that ends anything.
  minutes_per_step smallint check (minutes_per_step between 1 and 60),
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint first_then_has_two check (kind <> 'first_then' or jsonb_array_length(steps) = 2)
);
create index routines_child_idx on public.routines (child_id, sort_order);
create index routines_household_idx on public.routines (household_id);
create trigger routines_touch before update on public.routines
  for each row execute function public.touch_updated_at();
create trigger routines_household before insert or update on public.routines
  for each row execute function public.check_progress_household();

-- At most 20 routines and boards per child.
create or replace function public.check_routine_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.routines r where r.child_id = new.child_id and r.id <> new.id) >= 20 then
    raise exception 'too many routines';
  end if;
  return new;
end;
$$;
create trigger routines_limit before insert on public.routines
  for each row execute function public.check_routine_limit();

-- Ticks for one day. A step can be ticked by the child or by a grown-up.
create table public.routine_checks (
  routine_id uuid not null references public.routines (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  child_id uuid not null references public.child_profiles (id) on delete cascade,
  day date not null,
  step smallint not null check (step between 0 and 11),
  checked_at timestamptz not null default now(),
  primary key (routine_id, day, step)
);
create index routine_checks_child_idx on public.routine_checks (child_id, day);
create index routine_checks_household_idx on public.routine_checks (household_id);
create trigger routine_checks_household before insert or update on public.routine_checks
  for each row execute function public.check_progress_household();

-- Stories a grown-up picked for something coming up ("Dentist on Friday").
create table public.story_picks (
  child_id uuid not null references public.child_profiles (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  note text check (char_length(note) <= 80),
  created_at timestamptz not null default now(),
  primary key (child_id, lesson_id)
);
create index story_picks_household_idx on public.story_picks (household_id);
create trigger story_picks_household before insert or update on public.story_picks
  for each row execute function public.check_progress_household();

alter table public.routines enable row level security;
alter table public.routine_checks enable row level security;
alter table public.story_picks enable row level security;
-- Household adults only; support staff cannot read routines either.
create policy routines_household on public.routines for all to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));
create policy routine_checks_household on public.routine_checks for all to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));
create policy story_picks_household on public.story_picks for all to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));

-- The child's routines with today's ticks. "day" comes from the device so a
-- routine resets at the family's own midnight; it must be within a day of now.
create or replace function public.child_routines(token text, day date)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', r.id, 'kind', r.kind, 'title', r.title, 'steps', r.steps, 'read_aloud', r.read_aloud,
      'minutes_per_step', r.minutes_per_step,
      'done', coalesce((select jsonb_agg(k.step order by k.step) from public.routine_checks k
                        where k.routine_id = r.id and k.day = child_routines.day), '[]'::jsonb))
    order by r.sort_order, r.created_at), '[]'::jsonb)
  from public.child_session_child(token) c
  join public.routines r on r.child_id = c.id and r.is_active
  where c.id is not null and abs(child_routines.day - (now() at time zone 'utc')::date) <= 1;
$$;
revoke all on function public.child_routines(text, date) from public;
grant execute on function public.child_routines(text, date) to anon, authenticated;

create or replace function public.child_check_routine_step(token text, routine uuid, day date, step int, done boolean)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c public.child_profiles;
  r public.routines;
begin
  c := public.child_session_child(token);
  if c.id is null then return false; end if;
  if abs(day - (now() at time zone 'utc')::date) > 1 then return false; end if;
  select * into r from public.routines x where x.id = routine and x.child_id = c.id and x.is_active;
  if not found or step < 0 or step >= jsonb_array_length(r.steps) then return false; end if;
  if done then
    insert into public.routine_checks (routine_id, household_id, child_id, day, step)
    values (r.id, c.household_id, c.id, day, step)
    on conflict do nothing;
  else
    delete from public.routine_checks k where k.routine_id = r.id and k.day = child_check_routine_step.day and k.step = child_check_routine_step.step;
  end if;
  return true;
end;
$$;
revoke all on function public.child_check_routine_step(text, uuid, date, int, boolean) from public;
grant execute on function public.child_check_routine_step(text, uuid, date, int, boolean) to anon, authenticated;

create or replace function public.child_story_picks(token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('lesson_id', s.lesson_id, 'note', s.note) order by s.created_at desc), '[]'::jsonb)
  from public.child_session_child(token) c
  join public.story_picks s on s.child_id = c.id
  where c.id is not null;
$$;
revoke all on function public.child_story_picks(text) from public;
grant execute on function public.child_story_picks(text) to anon, authenticated;

-- Dashboard sections a grown-up can hide now include routines and stories.
alter table public.learning_profiles drop constraint learning_profiles_hidden_sections_check;
alter table public.learning_profiles add constraint learning_profiles_hidden_sections_check
  check (hidden_sections <@ array['goals', 'challenges', 'trophies', 'calm', 'settings', 'routines', 'stories']::text[]);

-- One campus building gathers the Every Ability courses, routines and stories.
alter table public.campus_locations drop constraint campus_locations_feature_check;
alter table public.campus_locations add constraint campus_locations_feature_check
  check (feature in ('welcome', 'library', 'achievements', 'trophies', 'graduation', 'every_ability'));

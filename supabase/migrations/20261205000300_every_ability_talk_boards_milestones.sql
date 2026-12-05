-- Every Ability, Phase Three part 2: talk boards and goal milestones.
--
-- Talk boards are picture boards a grown-up builds for one child. The child
-- taps pictures to build a short message that the device reads aloud with its
-- own voice. What the child taps is never stored or sent anywhere: a
-- communication record is sensitive, so only the board itself is saved.
--
-- Goal milestones are small steps toward one of the child's goals. Only a
-- grown-up marks a step reached, and may note how it was done. Nothing here
-- compares children or calls a step late.

-- ---------------------------------------------------------------------------
-- Talk boards
-- ---------------------------------------------------------------------------
create table public.talk_boards (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  child_id uuid not null references public.child_profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 60),
  -- [{ "icon": "💧", "label": "Drink, please" }]
  cells jsonb not null check (
    jsonb_typeof(cells) = 'array' and jsonb_array_length(cells) between 1 and 24
    and octet_length(cells::text) <= 6000),
  columns smallint not null default 3 check (columns between 2 and 6),
  template text check (template ~ '^[a-z0-9-]{1,40}$'),
  read_aloud boolean not null default true,
  sort_order int not null default 0,
  is_active boolean not null default true,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index talk_boards_child_idx on public.talk_boards (child_id, sort_order);
create index talk_boards_household_idx on public.talk_boards (household_id);
create trigger talk_boards_touch before update on public.talk_boards
  for each row execute function public.touch_updated_at();
create trigger talk_boards_household before insert or update on public.talk_boards
  for each row execute function public.check_progress_household();

-- At most 12 talk boards per child.
create or replace function public.check_talk_board_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.talk_boards b where b.child_id = new.child_id and b.id <> new.id) >= 12 then
    raise exception 'too many talk boards';
  end if;
  return new;
end;
$$;
create trigger talk_boards_limit before insert on public.talk_boards
  for each row execute function public.check_talk_board_limit();

alter table public.talk_boards enable row level security;
-- Household adults only; support staff cannot read talk boards.
create policy talk_boards_household on public.talk_boards for all to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));

-- The child's active boards. Read-only for the child.
create or replace function public.child_talk_boards(token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', b.id, 'title', b.title, 'cells', b.cells, 'columns', b.columns, 'read_aloud', b.read_aloud)
    order by b.sort_order, b.created_at), '[]'::jsonb)
  from public.child_session_child(token) c
  join public.talk_boards b on b.child_id = c.id and b.is_active
  where c.id is not null;
$$;
revoke all on function public.child_talk_boards(text) from public;
grant execute on function public.child_talk_boards(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Goal milestones
-- ---------------------------------------------------------------------------
create table public.goal_milestones (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.learning_goals (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  child_id uuid not null references public.child_profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 2 and 100),
  sort_order int not null default 0,
  reached_at timestamptz,
  how_done text[] not null default '{}'
    check (how_done <@ array['independently', 'visual_support', 'verbal_support', 'assistive_technology', 'caregiver_help', 'other_support']::text[]),
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index goal_milestones_goal_idx on public.goal_milestones (goal_id, sort_order);
create index goal_milestones_child_idx on public.goal_milestones (child_id);
create index goal_milestones_household_idx on public.goal_milestones (household_id);
create trigger goal_milestones_touch before update on public.goal_milestones
  for each row execute function public.touch_updated_at();
create trigger goal_milestones_household before insert or update on public.goal_milestones
  for each row execute function public.check_progress_household();

-- A milestone belongs to a goal of the same child, and a goal has at most 10.
create or replace function public.check_goal_milestone()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.learning_goals g where g.id = new.goal_id and g.child_id = new.child_id) then
    raise exception 'milestone goal does not belong to child';
  end if;
  if tg_op = 'INSERT' and (select count(*) from public.goal_milestones m where m.goal_id = new.goal_id) >= 10 then
    raise exception 'too many milestones';
  end if;
  return new;
end;
$$;
create trigger goal_milestones_check before insert or update on public.goal_milestones
  for each row execute function public.check_goal_milestone();

alter table public.goal_milestones enable row level security;
create policy goal_milestones_household on public.goal_milestones for all to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));

-- The child's milestones for active goals and goals reached in the last 30 days.
-- Read-only: only a grown-up marks a step reached.
create or replace function public.child_goal_milestones(token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'goal_id', m.goal_id, 'title', m.title, 'reached', m.reached_at is not null)
    order by m.goal_id, m.sort_order, m.created_at), '[]'::jsonb)
  from public.child_session_child(token) c
  join public.goal_milestones m on m.child_id = c.id
  join public.learning_goals g on g.id = m.goal_id
  where c.id is not null
    and (g.status = 'active' or (g.status = 'achieved' and g.achieved_at > now() - interval '30 days'));
$$;
revoke all on function public.child_goal_milestones(text) from public;
grant execute on function public.child_goal_milestones(text) to anon, authenticated;

-- A grown-up can hide the talk board from the child's home screen.
alter table public.learning_profiles drop constraint learning_profiles_hidden_sections_check;
alter table public.learning_profiles add constraint learning_profiles_hidden_sections_check
  check (hidden_sections <@ array['goals', 'challenges', 'trophies', 'calm', 'settings', 'routines', 'stories', 'talk']::text[]);

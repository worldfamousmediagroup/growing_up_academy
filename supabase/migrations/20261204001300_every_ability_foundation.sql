-- Every Ability, Phase One: the inclusive foundation (approved 2026-12-04).
--
-- A platform-wide adaptive learning layer. Everything here is about how a
-- child likes to learn (preferences and supports), never why: there is no
-- diagnosis, condition or medical field anywhere, by design. Every setting is
-- available on every plan, so nothing here checks entitlements.

-- ---------------------------------------------------------------------------
-- Learning profiles: one row per child, created when a parent first saves.
-- A child with no row simply uses the defaults below.
-- ---------------------------------------------------------------------------
create table public.learning_profiles (
  child_id uuid primary key references public.child_profiles (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  preset text check (preset in ('calm_quiet', 'big_clear', 'read_to_me', 'one_step', 'tap_no_timers')),
  -- Instructions
  instruction_level text not null default 'standard' check (instruction_level in ('simplified', 'standard', 'detailed')),
  one_step_at_a_time boolean not null default false,
  picture_instructions boolean not null default false,
  reading_level smallint check (reading_level between 1 and 5),
  lesson_length text not null default 'standard' check (lesson_length in ('short', 'standard', 'long')),
  extra_practice boolean not null default false,
  -- Reading and seeing
  text_size text not null default 'standard' check (text_size in ('standard', 'large', 'larger', 'largest')),
  dyslexia_font boolean not null default false,
  spacing text not null default 'standard' check (spacing in ('standard', 'wide', 'wider')),
  high_contrast boolean not null default false,
  simplified_layout boolean not null default false,
  large_buttons boolean not null default false,
  symbols_with_words boolean not null default false,
  -- Sound
  read_aloud boolean not null default true,
  narration_rate numeric(3, 2) not null default 1.00 check (narration_rate between 0.50 and 1.50),
  captions boolean not null default true,
  sound_effects smallint not null default 70 check (sound_effects between 0 and 100),
  music smallint not null default 0 check (music between 0 and 100),
  mute_all boolean not null default false,
  -- Comfort (sensory)
  reduced_motion boolean not null default false,
  quiet_mode boolean not null default false,
  simple_backgrounds boolean not null default false,
  celebrations boolean not null default true,
  break_reminder_minutes smallint check (break_reminder_minutes between 5 and 60),
  -- Interaction
  tap_instead_of_drag boolean not null default false,
  no_timers boolean not null default false,
  extra_time boolean not null default false,
  -- Dashboard
  simplified_dashboard boolean not null default false,
  hidden_sections text[] not null default '{}'
    check (hidden_sections <@ array['goals', 'challenges', 'trophies', 'calm', 'settings']::text[]),
  -- Which comfort controls the child may change on their own device
  child_can_change text[] not null default array['text_size']::text[]
    check (child_can_change <@ array['text_size', 'read_aloud', 'reduced_motion', 'high_contrast']::text[]),
  -- Ways the child likes to communicate (used by My Growth Journey onboarding too)
  communication text[] not null default '{}'
    check (communication <@ array['picture', 'symbol', 'text', 'spoken', 'touch', 'sign', 'device']::text[]),
  updated_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index learning_profiles_household_idx on public.learning_profiles (household_id);
create trigger learning_profiles_touch before update on public.learning_profiles
  for each row execute function public.touch_updated_at();
create trigger learning_profiles_household before insert or update on public.learning_profiles
  for each row execute function public.check_progress_household();

-- ---------------------------------------------------------------------------
-- Support levels per program: guided, supported or independent. Never a
-- global rating; a child can be guided in one course and independent in another.
-- ---------------------------------------------------------------------------
create table public.support_levels (
  child_id uuid not null references public.child_profiles (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  program_id uuid not null references public.programs (id) on delete cascade,
  level text not null check (level in ('guided', 'supported', 'independent')),
  updated_at timestamptz not null default now(),
  primary key (child_id, program_id)
);
create index support_levels_household_idx on public.support_levels (household_id);
create trigger support_levels_touch before update on public.support_levels
  for each row execute function public.touch_updated_at();
create trigger support_levels_household before insert or update on public.support_levels
  for each row execute function public.check_progress_household();

-- ---------------------------------------------------------------------------
-- Personal learning goals, written by a parent (or from onboarding).
-- ---------------------------------------------------------------------------
create table public.learning_goals (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.child_profiles (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 3 and 140),
  program_id uuid references public.programs (id) on delete set null,
  rank int check (rank between 1 and 50),
  source text not null default 'parent' check (source in ('onboarding', 'parent')),
  status text not null default 'active' check (status in ('active', 'achieved', 'paused')),
  achieved_at timestamptz,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index learning_goals_child_idx on public.learning_goals (child_id, status);
create index learning_goals_household_idx on public.learning_goals (household_id);
create trigger learning_goals_touch before update on public.learning_goals
  for each row execute function public.touch_updated_at();
create trigger learning_goals_household before insert or update on public.learning_goals
  for each row execute function public.check_progress_household();

-- A household can keep at most 20 active goals per child.
create or replace function public.check_goal_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'active' and (
    select count(*) from public.learning_goals g
    where g.child_id = new.child_id and g.status = 'active' and g.id <> new.id
  ) >= 20 then
    raise exception 'too many active goals';
  end if;
  return new;
end;
$$;
create trigger learning_goals_limit before insert or update on public.learning_goals
  for each row execute function public.check_goal_limit();

alter table public.learning_profiles enable row level security;
alter table public.support_levels enable row level security;
alter table public.learning_goals enable row level security;

-- Only adults in the household. Support staff deliberately cannot read these:
-- learning preferences are treated as sensitive.
create policy learning_profiles_household on public.learning_profiles for all to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));
create policy support_levels_household on public.support_levels for all to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));
create policy learning_goals_household on public.learning_goals for all to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));

-- ---------------------------------------------------------------------------
-- Every Ability courses are ordinary programs in a second collection.
-- ---------------------------------------------------------------------------
alter table public.programs add column collection text not null default 'core'
  check (collection in ('core', 'every_ability'));

-- ---------------------------------------------------------------------------
-- Lesson variants: simplified and detailed versions of a lesson. The standard
-- version stays in lessons.body; a missing variant falls back to it.
-- ---------------------------------------------------------------------------
create table public.lesson_variants (
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  level text not null check (level in ('simplified', 'detailed')),
  body jsonb not null default '[]'::jsonb check (jsonb_typeof(body) = 'array'),
  reading_level smallint check (reading_level between 1 and 5),
  is_sample boolean not null default true,
  status public.content_status not null default 'draft',
  publish_at timestamptz,
  updated_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (lesson_id, level)
);
create trigger lesson_variants_touch before update on public.lesson_variants
  for each row execute function public.touch_updated_at();
alter table public.lesson_variants enable row level security;
create policy lesson_variants_read on public.lesson_variants for select to anon, authenticated
  using (public.is_live(status, publish_at) or public.is_staff());
create policy lesson_variants_write on public.lesson_variants for all to authenticated
  using (public.has_staff_role('{content_editor,content_reviewer}'))
  with check (public.has_staff_role('{content_editor,content_reviewer}'));

-- ---------------------------------------------------------------------------
-- Review sign-offs: educational, accessibility and representation. Content
-- stays labeled draft on screen until it has the sign-offs it needs.
-- ---------------------------------------------------------------------------
create table public.content_reviews (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('program', 'lesson', 'storybook', 'activity', 'achievement')),
  entity_id uuid not null,
  review_kind text not null check (review_kind in ('educational', 'accessibility', 'representation')),
  outcome text not null check (outcome in ('approved', 'changes_requested')),
  reviewer_name text not null check (char_length(btrim(reviewer_name)) between 2 and 120),
  reviewer_role text check (char_length(reviewer_role) <= 120),
  notes text check (char_length(notes) <= 2000),
  content_version int,
  recorded_by uuid references auth.users (id) on delete set null default auth.uid(),
  reviewed_on date not null default current_date,
  created_at timestamptz not null default now()
);
create index content_reviews_entity_idx on public.content_reviews (entity_type, entity_id, review_kind);
alter table public.content_reviews enable row level security;
create policy content_reviews_read on public.content_reviews for select to authenticated
  using (public.has_staff_role('{content_editor,content_reviewer}'));
-- Only reviewers record sign-offs, and they are never edited afterwards.
create policy content_reviews_insert on public.content_reviews for insert to authenticated
  with check (public.has_staff_role('{content_reviewer}') and recorded_by = (select auth.uid()));

insert into public.feature_flags (key, description, enabled)
values ('every_ability', 'Every Ability courses and tools (private preview only until launch is approved)', true)
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- What the child's device may read: its own display settings and support
-- levels, through the child session token (no adult session on the device).
-- ---------------------------------------------------------------------------
create or replace function public.child_learning_profile(token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'profile', (select to_jsonb(p) - 'household_id' - 'updated_by' - 'created_at' - 'updated_at'
                from public.learning_profiles p where p.child_id = c.id),
    'support', coalesce((select jsonb_object_agg(pr.slug, s.level)
                         from public.support_levels s join public.programs pr on pr.id = s.program_id
                         where s.child_id = c.id), '{}'::jsonb),
    'goals', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'title', g.title) order by g.rank nulls last, g.created_at)
                       from public.learning_goals g where g.child_id = c.id and g.status = 'active'), '[]'::jsonb)
  )
  from public.child_session_child(token) c
  where c.id is not null;
$$;
revoke all on function public.child_learning_profile(text) from public;
grant execute on function public.child_learning_profile(text) to anon, authenticated;

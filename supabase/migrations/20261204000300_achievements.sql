-- The Official Achievement Handbook: real-world challenges, parent verification,
-- badges, levels, certificates and graduation. Phase One creates the structure;
-- the child-facing workflow is completed in Phase Two.

create table public.achievement_programs (
  id uuid primary key default gen_random_uuid(),
  program_id uuid references public.programs (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  description text not null default '',
  created_at timestamptz not null default now()
);

create table public.badges (
  id uuid primary key default gen_random_uuid(),
  achievement_program_id uuid not null references public.achievement_programs (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  meaning text not null default '',
  signature_color text not null default '#D9A441' check (signature_color ~ '^#[0-9A-Fa-f]{6}$'),
  artwork_asset_id uuid references public.media_assets (id) on delete set null,
  required_count int not null default 10 check (required_count > 0),
  sort_order int not null default 0,
  status public.content_status not null default 'draft',
  publish_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.achievements (
  id uuid primary key default gen_random_uuid(),
  badge_id uuid not null references public.badges (id) on delete cascade,
  number int not null,
  title text not null,
  objective text not null default '',
  instructions text not null default '',
  completion_requirements text not null default '',
  reflection_prompt text not null default '',
  related_lesson_id uuid references public.lessons (id) on delete set null,
  related_storybook_id uuid references public.storybooks (id) on delete set null,
  min_age int,
  status public.content_status not null default 'draft',
  publish_at timestamptz,
  created_at timestamptz not null default now(),
  unique (badge_id, number)
);

create table public.levels (
  id uuid primary key default gen_random_uuid(),
  achievement_program_id uuid not null references public.achievement_programs (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  title text not null,
  required_verified int not null check (required_verified > 0),
  requires_all_badges boolean not null default false,
  sort_order int not null default 0
);

-- Parents may adapt a challenge for disability, development or household circumstances.
create table public.achievement_adaptations (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  child_id uuid not null references public.child_profiles (id) on delete cascade,
  achievement_id uuid not null references public.achievements (id) on delete cascade,
  adapted_instructions text not null,
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (child_id, achievement_id)
);

create type public.submission_status as enum ('in_progress', 'ready_for_review', 'approved', 'more_practice');

create table public.achievement_submissions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  child_id uuid not null references public.child_profiles (id) on delete cascade,
  achievement_id uuid not null references public.achievements (id) on delete cascade,
  status public.submission_status not null default 'in_progress',
  child_reflection text check (char_length(child_reflection) <= 500),
  parent_feedback text check (char_length(parent_feedback) <= 500),
  reviewed_by uuid references auth.users (id) on delete set null,
  completed_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (child_id, achievement_id)
);
create index achievement_submissions_household_idx on public.achievement_submissions (household_id);
create trigger achievement_submissions_touch before update on public.achievement_submissions
  for each row execute function public.touch_updated_at();

-- Full history of every status change.
create table public.submission_events (
  id bigint generated always as identity primary key,
  submission_id uuid not null references public.achievement_submissions (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  from_status public.submission_status,
  to_status public.submission_status not null,
  actor uuid references auth.users (id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);

create or replace function public.log_submission_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.submission_events (submission_id, household_id, from_status, to_status, actor, note)
    values (
      new.id, new.household_id,
      case when tg_op = 'INSERT' then null else old.status end,
      new.status, (select auth.uid()), new.parent_feedback
    );
  end if;
  return new;
end;
$$;
create trigger achievement_submissions_log after insert or update on public.achievement_submissions
  for each row execute function public.log_submission_event();

-- Approval is a parent action. The child's view never reaches it (enforced in the
-- server layer), and the database requires a reviewer from the same household.
create or replace function public.check_submission_review()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.child_profiles c where c.id = new.child_id and c.household_id = new.household_id
  ) then
    raise exception 'child does not belong to household';
  end if;
  if new.status in ('approved', 'more_practice') then
    if new.reviewed_by is null or not exists (
      select 1 from public.household_members m
      where m.household_id = new.household_id and m.user_id = new.reviewed_by
    ) then
      raise exception 'only an adult in the household can review an achievement';
    end if;
  end if;
  return new;
end;
$$;
create trigger achievement_submissions_review before insert or update on public.achievement_submissions
  for each row execute function public.check_submission_review();

create table public.badge_awards (
  child_id uuid not null references public.child_profiles (id) on delete cascade,
  badge_id uuid not null references public.badges (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  awarded_at timestamptz not null default now(),
  primary key (child_id, badge_id)
);

create table public.level_awards (
  child_id uuid not null references public.child_profiles (id) on delete cascade,
  level_id uuid not null references public.levels (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  awarded_at timestamptz not null default now(),
  primary key (child_id, level_id)
);

create table public.certificates (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.child_profiles (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  kind text not null check (kind in ('badge', 'level', 'program', 'academy')),
  reference_id uuid,
  title text not null,
  issued_at timestamptz not null default now()
);

alter table public.achievement_programs enable row level security;
alter table public.badges enable row level security;
alter table public.achievements enable row level security;
alter table public.levels enable row level security;
alter table public.achievement_adaptations enable row level security;
alter table public.achievement_submissions enable row level security;
alter table public.submission_events enable row level security;
alter table public.badge_awards enable row level security;
alter table public.level_awards enable row level security;
alter table public.certificates enable row level security;

create policy achievement_programs_read on public.achievement_programs for select to anon, authenticated using (true);
create policy achievement_programs_write on public.achievement_programs for all to authenticated
  using (public.has_staff_role('{content_editor}')) with check (public.has_staff_role('{content_editor}'));
create policy badges_read on public.badges for select to anon, authenticated
  using (public.is_live(status, publish_at) or public.is_staff());
create policy badges_write on public.badges for all to authenticated
  using (public.has_staff_role('{content_editor}')) with check (public.has_staff_role('{content_editor}'));
create policy achievements_read on public.achievements for select to anon, authenticated
  using (public.is_live(status, publish_at) or public.is_staff());
create policy achievements_write on public.achievements for all to authenticated
  using (public.has_staff_role('{content_editor}')) with check (public.has_staff_role('{content_editor}'));
create policy levels_read on public.levels for select to anon, authenticated using (true);
create policy levels_write on public.levels for all to authenticated
  using (public.has_staff_role('{content_editor}')) with check (public.has_staff_role('{content_editor}'));

-- Household-private tables
create policy adaptations_all on public.achievement_adaptations for all to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));
create policy submissions_select on public.achievement_submissions for select to authenticated
  using (public.is_household_member(household_id) or public.has_staff_role('{support}'));
create policy submissions_insert on public.achievement_submissions for insert to authenticated
  with check (public.is_household_member(household_id));
create policy submissions_update on public.achievement_submissions for update to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));
create policy submission_events_select on public.submission_events for select to authenticated
  using (public.is_household_member(household_id) or public.has_staff_role('{support}'));
create policy badge_awards_select on public.badge_awards for select to authenticated
  using (public.is_household_member(household_id));
create policy level_awards_select on public.level_awards for select to authenticated
  using (public.is_household_member(household_id));
create policy certificates_select on public.certificates for select to authenticated
  using (public.is_household_member(household_id));

-- My Growth Journey, Phase One: data-driven onboarding questionnaire, the
-- objective map behind the rules-based recommender, onboarding sessions and
-- answers, and each child's personal learning plan.
--
-- Comfort, accessibility and communication settings live in Every Ability's
-- learning_profiles, and parent priorities in learning_goals; this migration
-- does not duplicate them.
--
-- Privacy: answers and plans are readable only by adults in the child's
-- household (and support staff). Nothing here is a score or a diagnosis.

-- ---------------------------------------------------------------------------
-- Small additions to existing tables.
-- ---------------------------------------------------------------------------
alter table public.child_profiles
  add column preferred_language text not null default 'en' check (preferred_language ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  add column difficulty text not null default 'matched' check (difficulty in ('easier', 'matched', 'challenging'));
-- Lets child-owned tables prove the child belongs to the same household.
alter table public.child_profiles add constraint child_profiles_id_household_key unique (id, household_id);

alter table public.household_members
  add column relationship text check (relationship is null or relationship in (
    'parent', 'guardian', 'grandparent', 'foster_parent', 'step_parent', 'other_relative', 'caregiver', 'other')),
  add column permissions jsonb not null default '{}'::jsonb check (jsonb_typeof(permissions) = 'object');

-- ---------------------------------------------------------------------------
-- Questionnaire versions and questions (admin-managed; Phase Two adds the builder).
-- ---------------------------------------------------------------------------
create table public.onboarding_versions (
  id uuid primary key default gen_random_uuid(),
  version int not null unique check (version >= 1),
  name text not null check (char_length(name) between 1 and 120),
  status public.content_status not null default 'draft',
  is_sample boolean not null default true,
  notes text not null default '',
  created_by uuid references auth.users (id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Only one version is live at a time.
create unique index onboarding_versions_one_published on public.onboarding_versions ((true)) where status = 'published';

create table public.assessment_categories (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.onboarding_versions (id) on delete cascade,
  key text not null check (key ~ '^[a-z0-9-]+$'),
  letter text not null check (letter ~ '^[A-Z]$'),
  name text not null,
  sensitive boolean not null default false,
  min_age int check (min_age between 3 and 21),
  sort_order int not null default 0,
  unique (version_id, key)
);

create type public.question_kind as enum ('skill', 'single', 'multi', 'rank', 'text', 'schedule', 'info');

create table public.assessment_questions (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.onboarding_versions (id) on delete cascade,
  category_id uuid references public.assessment_categories (id) on delete cascade,
  chapter text not null check (chapter in ('welcome', 'about', 'loves', 'strengths', 'goals', 'skills', 'learning')),
  key text not null check (key ~ '^[a-z0-9-]+$'),
  kind public.question_kind not null,
  prompt text not null check (char_length(prompt) between 1 and 300),
  prompt_older text check (prompt_older is null or char_length(prompt_older) between 1 and 300),
  options jsonb not null default '[]'::jsonb check (jsonb_typeof(options) = 'array'),
  objectives text[] not null default '{}',
  is_standard boolean not null default false,
  is_optional boolean not null default true,
  is_sensitive boolean not null default false,
  min_age int check (min_age between 3 and 21),
  max_age int check (max_age between 3 and 21),
  show_when jsonb check (show_when is null or jsonb_typeof(show_when) = 'object'),
  sort_order int not null default 0,
  archived_at timestamptz,
  unique (version_id, key)
);
create index assessment_questions_version_idx on public.assessment_questions (version_id, chapter, sort_order);

-- ---------------------------------------------------------------------------
-- Objective map: answers and goals on one side, content on the other.
-- ---------------------------------------------------------------------------
create table public.learning_objectives (
  key text primary key check (key ~ '^[a-z0-9-]+$'),
  name text not null check (char_length(name) between 1 and 120),
  area text not null check (area ~ '^[a-z0-9-]+$'),
  archived_at timestamptz,
  created_at timestamptz not null default now()
);

create type public.objective_target as enum (
  'goal', 'skill', 'strength', 'interest', 'program', 'course', 'lesson', 'storybook', 'activity', 'badge', 'achievement');

create table public.objective_mappings (
  id uuid primary key default gen_random_uuid(),
  objective_key text not null references public.learning_objectives (key) on delete cascade on update cascade,
  target_kind public.objective_target not null,
  target_key text not null check (char_length(target_key) between 1 and 200),
  weight numeric(3,2) not null default 1 check (weight > 0 and weight <= 1),
  unique (objective_key, target_kind, target_key)
);
create index objective_mappings_target_idx on public.objective_mappings (target_kind, target_key);

-- Weights and limits per questionnaire version. Weights must add up to 100.
create table public.recommendation_rules (
  version_id uuid primary key references public.onboarding_versions (id) on delete cascade,
  weight_priorities int not null default 40 check (weight_priorities between 0 and 100),
  weight_practice int not null default 25 check (weight_practice between 0 and 100),
  weight_readiness int not null default 20 check (weight_readiness between 0 and 100),
  weight_interests int not null default 10 check (weight_interests between 0 and 100),
  weight_engagement int not null default 5 check (weight_engagement between 0 and 10),
  goal_rank_factor numeric[] not null default '{1.0,0.85,0.7,0.55,0.4}',
  max_programs int not null default 3 check (max_programs between 1 and 5),
  max_lessons_7_days int not null default 5 check (max_lessons_7_days between 1 and 10),
  max_challenges_30_days int not null default 6 check (max_challenges_30_days between 1 and 20),
  updated_at timestamptz not null default now(),
  check (weight_priorities + weight_practice + weight_readiness + weight_interests + weight_engagement = 100)
);

-- ---------------------------------------------------------------------------
-- Family data: sessions, answers, the child's journey profile.
-- ---------------------------------------------------------------------------
create type public.onboarding_status as enum ('in_progress', 'completed', 'abandoned');

create table public.onboarding_sessions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  child_id uuid not null,
  version_id uuid not null references public.onboarding_versions (id),
  status public.onboarding_status not null default 'in_progress',
  depth text not null default 'standard' check (depth in ('standard', 'deep')),
  current_step text not null default 'welcome' check (char_length(current_step) between 1 and 80),
  started_by uuid references auth.users (id) on delete set null,
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  foreign key (child_id, household_id) references public.child_profiles (id, household_id) on delete cascade
);
create index onboarding_sessions_child_idx on public.onboarding_sessions (child_id, started_at desc);
create index onboarding_sessions_household_idx on public.onboarding_sessions (household_id);
-- At most one unfinished onboarding per child.
create unique index onboarding_sessions_one_open on public.onboarding_sessions (child_id) where status = 'in_progress';

create table public.assessment_responses (
  session_id uuid not null references public.onboarding_sessions (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  child_id uuid not null,
  question_key text not null check (question_key ~ '^[a-z0-9-]+$'),
  value jsonb not null check (pg_column_size(value) <= 4000),
  accommodated boolean not null default false,
  more_practice boolean not null default false,
  answered_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (session_id, question_key),
  foreign key (child_id, household_id) references public.child_profiles (id, household_id) on delete cascade
);
create index assessment_responses_child_idx on public.assessment_responses (child_id);

create table public.child_journey_profiles (
  child_id uuid primary key,
  household_id uuid not null references public.households (id) on delete cascade,
  strengths text[] not null default '{}',
  traits text[] not null default '{}',
  environment text[] not null default '{}',
  progress_hopes text[] not null default '{}',
  days text not null default 'flexible' check (days in ('2', '3', '4', '5', 'flexible')),
  minutes int not null default 10 check (minutes between 3 and 60),
  times text[] not null default '{}' check (times <@ array['before-school', 'after-school', 'evening', 'weekends', 'flexible']),
  involvement text not null default 'flexible' check (involvement in ('together', 'supervise', 'review', 'approve', 'flexible')),
  updated_at timestamptz not null default now(),
  foreign key (child_id, household_id) references public.child_profiles (id, household_id) on delete cascade,
  check (cardinality(strengths) <= 30 and cardinality(traits) <= 30 and cardinality(environment) <= 20 and cardinality(progress_hopes) <= 20)
);
create index child_journey_profiles_household_idx on public.child_journey_profiles (household_id);

-- ---------------------------------------------------------------------------
-- Plans: a draft the parent approves; older plans are kept as history.
-- ---------------------------------------------------------------------------
create type public.plan_status as enum ('draft', 'approved', 'replaced');

create table public.learning_plans (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  child_id uuid not null,
  session_id uuid references public.onboarding_sessions (id) on delete set null,
  version_id uuid references public.onboarding_versions (id) on delete set null,
  status public.plan_status not null default 'draft',
  rules_snapshot jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  approved_by uuid references auth.users (id) on delete set null,
  approved_at timestamptz,
  foreign key (child_id, household_id) references public.child_profiles (id, household_id) on delete cascade,
  check ((status = 'approved') = (approved_at is not null) or status = 'replaced')
);
create index learning_plans_child_idx on public.learning_plans (child_id, created_at desc);
create index learning_plans_household_idx on public.learning_plans (household_id);
create unique index learning_plans_one_approved on public.learning_plans (child_id) where status = 'approved';

create table public.learning_plan_items (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.learning_plans (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  kind text not null check (kind in ('welcome', 'program', 'lesson', 'storybook', 'game', 'achievement')),
  item_key text not null check (char_length(item_key) between 1 and 200),
  title text not null check (char_length(title) between 1 and 200),
  program_slug text,
  horizon int not null check (horizon in (7, 30, 90)),
  sort_order int not null default 0,
  reason text not null check (char_length(reason) between 1 and 400),
  factors jsonb not null default '{}'::jsonb,
  is_premium boolean not null default false,
  source text not null default 'engine' check (source in ('engine', 'parent')),
  status text not null default 'planned' check (status in ('planned', 'done', 'removed')),
  unique (plan_id, kind, item_key)
);
create index learning_plan_items_plan_idx on public.learning_plan_items (plan_id, horizon, sort_order);
create index learning_plan_items_household_idx on public.learning_plan_items (household_id);

create table public.learning_milestones (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.learning_plans (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  goal text not null check (goal ~ '^[a-z0-9-]+$'),
  objective_key text not null check (objective_key ~ '^[a-z0-9-]+$'),
  title text not null check (char_length(title) between 1 and 200),
  child_title text not null check (char_length(child_title) between 1 and 60),
  horizon int not null check (horizon in (30, 90)),
  status text not null default 'open' check (status in ('open', 'practicing', 'met', 'paused')),
  confirmed_by uuid references auth.users (id) on delete set null,
  confirmed_at timestamptz,
  sort_order int not null default 0
);
create index learning_milestones_plan_idx on public.learning_milestones (plan_id);
create index learning_milestones_household_idx on public.learning_milestones (household_id);

-- Plan items and milestones must belong to the same household as their plan.
create or replace function public.journey_same_household()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (select 1 from public.learning_plans p where p.id = new.plan_id and p.household_id = new.household_id) then
    raise exception 'plan belongs to another household' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger learning_plan_items_household before insert or update on public.learning_plan_items
  for each row execute function public.journey_same_household();
create trigger learning_milestones_household before insert or update on public.learning_milestones
  for each row execute function public.journey_same_household();

create or replace function public.assessment_response_session_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.onboarding_sessions s
    where s.id = new.session_id and s.child_id = new.child_id and s.household_id = new.household_id
  ) then
    raise exception 'answer does not match its onboarding session' using errcode = '42501';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
create trigger assessment_responses_guard before insert or update on public.assessment_responses
  for each row execute function public.assessment_response_session_guard();

-- Approving a plan replaces the previous approved plan for that child, and is audit-logged.
create or replace function public.approve_learning_plan(plan uuid)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  p public.learning_plans;
begin
  select * into p from public.learning_plans where id = plan;
  if p.id is null or not public.is_household_member(p.household_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if not public.has_active_consent(p.household_id) then
    raise exception 'parental consent is required' using errcode = '42501';
  end if;
  if p.status <> 'draft' then return false; end if;
  update public.learning_plans set status = 'replaced'
    where child_id = p.child_id and status = 'approved';
  update public.learning_plans set status = 'approved', approved_by = (select auth.uid()), approved_at = now()
    where id = plan;
  perform public.log_audit('learning_plan.approve', 'learning_plan', plan::text, jsonb_build_object('child_id', p.child_id));
  return true;
end;
$$;
revoke execute on function public.approve_learning_plan(uuid) from public, anon;
grant execute on function public.approve_learning_plan(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Row-level security.
-- ---------------------------------------------------------------------------
alter table public.onboarding_versions enable row level security;
alter table public.assessment_categories enable row level security;
alter table public.assessment_questions enable row level security;
alter table public.learning_objectives enable row level security;
alter table public.objective_mappings enable row level security;
alter table public.recommendation_rules enable row level security;
alter table public.onboarding_sessions enable row level security;
alter table public.assessment_responses enable row level security;
alter table public.child_journey_profiles enable row level security;
alter table public.learning_plans enable row level security;
alter table public.learning_plan_items enable row level security;
alter table public.learning_milestones enable row level security;

-- The published questionnaire and the objective map are readable by signed-in
-- adults (no child data in them); content staff manage them.
create policy onboarding_versions_read on public.onboarding_versions for select to authenticated
  using (status = 'published' or public.has_staff_role('{content_editor,content_reviewer}'));
create policy onboarding_versions_staff on public.onboarding_versions for all to authenticated
  using (public.has_staff_role('{content_editor}')) with check (public.has_staff_role('{content_editor}'));

create policy assessment_categories_read on public.assessment_categories for select to authenticated
  using (exists (select 1 from public.onboarding_versions v where v.id = version_id and v.status = 'published')
         or public.has_staff_role('{content_editor,content_reviewer}'));
create policy assessment_categories_staff on public.assessment_categories for all to authenticated
  using (public.has_staff_role('{content_editor}')) with check (public.has_staff_role('{content_editor}'));

create policy assessment_questions_read on public.assessment_questions for select to authenticated
  using (exists (select 1 from public.onboarding_versions v where v.id = version_id and v.status = 'published')
         or public.has_staff_role('{content_editor,content_reviewer}'));
create policy assessment_questions_staff on public.assessment_questions for all to authenticated
  using (public.has_staff_role('{content_editor}')) with check (public.has_staff_role('{content_editor}'));

create policy learning_objectives_read on public.learning_objectives for select to authenticated using (true);
create policy learning_objectives_staff on public.learning_objectives for all to authenticated
  using (public.has_staff_role('{content_editor}')) with check (public.has_staff_role('{content_editor}'));
create policy objective_mappings_read on public.objective_mappings for select to authenticated using (true);
create policy objective_mappings_staff on public.objective_mappings for all to authenticated
  using (public.has_staff_role('{content_editor}')) with check (public.has_staff_role('{content_editor}'));
create policy recommendation_rules_read on public.recommendation_rules for select to authenticated using (true);
create policy recommendation_rules_staff on public.recommendation_rules for all to authenticated
  using (public.has_staff_role('{content_editor}')) with check (public.has_staff_role('{content_editor}'));

-- Family rows: household adults only; support staff may read for a support case.
create policy onboarding_sessions_select on public.onboarding_sessions for select to authenticated
  using (public.is_household_member(household_id) or public.has_staff_role('{support}'));
create policy onboarding_sessions_insert on public.onboarding_sessions for insert to authenticated
  with check (public.is_household_member(household_id) and public.has_active_consent(household_id));
create policy onboarding_sessions_update on public.onboarding_sessions for update to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));
create policy onboarding_sessions_delete on public.onboarding_sessions for delete to authenticated
  using (public.is_household_member(household_id));

create policy assessment_responses_select on public.assessment_responses for select to authenticated
  using (public.is_household_member(household_id) or public.has_staff_role('{support}'));
create policy assessment_responses_write on public.assessment_responses for insert to authenticated
  with check (public.is_household_member(household_id) and public.has_active_consent(household_id));
create policy assessment_responses_update on public.assessment_responses for update to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));
create policy assessment_responses_delete on public.assessment_responses for delete to authenticated
  using (public.is_household_member(household_id));

create policy child_journey_profiles_select on public.child_journey_profiles for select to authenticated
  using (public.is_household_member(household_id) or public.has_staff_role('{support}'));
create policy child_journey_profiles_insert on public.child_journey_profiles for insert to authenticated
  with check (public.is_household_member(household_id) and public.has_active_consent(household_id));
create policy child_journey_profiles_update on public.child_journey_profiles for update to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));

create policy learning_plans_select on public.learning_plans for select to authenticated
  using (public.is_household_member(household_id) or public.has_staff_role('{support}'));
-- New plans are always drafts; approval goes through approve_learning_plan().
create policy learning_plans_insert on public.learning_plans for insert to authenticated
  with check (public.is_household_member(household_id) and public.has_active_consent(household_id) and status = 'draft');
create policy learning_plans_delete on public.learning_plans for delete to authenticated
  using (public.is_household_member(household_id) and status = 'draft');

create policy learning_plan_items_select on public.learning_plan_items for select to authenticated
  using (public.is_household_member(household_id) or public.has_staff_role('{support}'));
create policy learning_plan_items_insert on public.learning_plan_items for insert to authenticated
  with check (public.is_household_member(household_id));
create policy learning_plan_items_update on public.learning_plan_items for update to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));
create policy learning_plan_items_delete on public.learning_plan_items for delete to authenticated
  using (public.is_household_member(household_id));

create policy learning_milestones_select on public.learning_milestones for select to authenticated
  using (public.is_household_member(household_id) or public.has_staff_role('{support}'));
create policy learning_milestones_insert on public.learning_milestones for insert to authenticated
  with check (public.is_household_member(household_id));
create policy learning_milestones_update on public.learning_milestones for update to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));
create policy learning_milestones_delete on public.learning_milestones for delete to authenticated
  using (public.is_household_member(household_id));

-- Nothing here is readable without signing in.
revoke all on public.onboarding_versions, public.assessment_categories, public.assessment_questions,
  public.learning_objectives, public.objective_mappings, public.recommendation_rules,
  public.onboarding_sessions, public.assessment_responses, public.child_journey_profiles,
  public.learning_plans, public.learning_plan_items, public.learning_milestones from anon;
-- Plan status changes only through approve_learning_plan().
revoke update on public.learning_plans from authenticated;

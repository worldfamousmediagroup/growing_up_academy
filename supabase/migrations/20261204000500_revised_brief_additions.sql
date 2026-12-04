-- Additions from the revised master brief (2026-12-04): fuller achievement
-- statuses and fields, character roles, localization, parent resources,
-- family calendar, brand assets and the media production queue.

-- Achievement statuses: not started, in progress, ready for review,
-- additional practice requested (more_practice), approved, completed.
alter type public.submission_status add value if not exists 'not_started' before 'in_progress';
alter type public.submission_status add value if not exists 'completed' after 'more_practice';

alter table public.achievements
  add column estimated_minutes int check (estimated_minutes between 1 and 10080),
  add column materials text not null default '',
  add column verification_requirements text not null default '',
  add column is_recurring boolean not null default false,
  add column required_days int not null default 1 check (required_days between 1 and 60);

-- Multi-day challenges: one check-in per day, counted toward required_days.
create table public.achievement_checkins (
  submission_id uuid not null references public.achievement_submissions (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  day date not null,
  note text check (char_length(note) <= 280),
  created_at timestamptz not null default now(),
  primary key (submission_id, day)
);

-- Characters: educational role, mentor for a program, relationships.
alter table public.characters
  add column educational_role text not null default '',
  add column program_id uuid references public.programs (id) on delete set null,
  add column relationships jsonb not null default '[]'::jsonb;

-- ---------------------------------------------------------------------------
-- Localization: reviewed translations per language and cultural context.
-- ---------------------------------------------------------------------------
create table public.content_translations (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id uuid not null,
  locale text not null check (locale ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  fields jsonb not null default '{}'::jsonb,
  status public.content_status not null default 'draft',
  reviewed_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (entity_type, entity_id, locale)
);

-- ---------------------------------------------------------------------------
-- Parent resource center
-- ---------------------------------------------------------------------------
create table public.parent_resources (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  title text not null,
  summary text not null default '',
  category text not null default 'guide' check (category in ('guide', 'conversation_starters', 'worksheet', 'household_challenge', 'activity_guide')),
  body jsonb not null default '[]'::jsonb check (jsonb_typeof(body) = 'array'),
  min_age int,
  max_age int,
  program_id uuid references public.programs (id) on delete set null,
  is_sample boolean not null default false,
  status public.content_status not null default 'draft',
  publish_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger parent_resources_touch before update on public.parent_resources
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Family activity calendar (parents schedule real-world activities)
-- ---------------------------------------------------------------------------
create table public.family_events (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  child_id uuid references public.child_profiles (id) on delete cascade,
  achievement_id uuid references public.achievements (id) on delete set null,
  title text not null check (char_length(title) between 1 and 120),
  starts_on date not null,
  remind boolean not null default false,
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index family_events_household_idx on public.family_events (household_id, starts_on);

-- ---------------------------------------------------------------------------
-- Brand assets: only approved files are used on the site.
-- ---------------------------------------------------------------------------
create table public.brand_assets (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('primary_logo', 'horizontal_logo', 'emblem', 'transparent_logo', 'favicon', 'app_icon', 'social_avatar', 'light_logo', 'dark_logo', 'typography', 'color_spec')),
  title text not null,
  path text not null,
  approval public.approval_state not null default 'proposed',
  notes text not null default '',
  approved_by uuid references auth.users (id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Media production queue (admin-only AI-assisted production studio)
-- ---------------------------------------------------------------------------
create table public.media_jobs (
  id uuid primary key default gen_random_uuid(),
  requested_asset text not null,
  asset_kind text not null check (asset_kind in ('illustration', 'narration', 'animation', 'video', 'script', 'quiz', 'music', 'other')),
  program_id uuid references public.programs (id) on delete set null,
  lesson_id uuid references public.lessons (id) on delete set null,
  character_ids uuid[] not null default '{}',
  provider text not null default 'manual',
  generation_status text not null default 'requested' check (generation_status in ('requested', 'generating', 'generated', 'failed')),
  review_status text not null default 'not_reviewed' check (review_status in ('not_reviewed', 'changes_requested', 'reviewed')),
  approval public.approval_state not null default 'proposed',
  estimated_cost_cents int,
  actual_cost_cents int,
  license_notes text not null default '',
  published_asset_id uuid references public.media_assets (id) on delete set null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger media_jobs_touch before update on public.media_jobs
  for each row execute function public.touch_updated_at();

alter table public.media_assets
  add column license_notes text not null default '',
  add column source text not null default 'original';

-- ---------------------------------------------------------------------------
-- Adult newsletter sign-ups (never children)
-- ---------------------------------------------------------------------------
create table public.newsletter_signups (
  email text primary key check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  confirmed_adult boolean not null check (confirmed_adult),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table public.achievement_checkins enable row level security;
alter table public.content_translations enable row level security;
alter table public.parent_resources enable row level security;
alter table public.family_events enable row level security;
alter table public.brand_assets enable row level security;
alter table public.media_jobs enable row level security;
alter table public.newsletter_signups enable row level security;

create policy checkins_household on public.achievement_checkins for all to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));

create policy translations_read on public.content_translations for select to anon, authenticated
  using (public.is_live(status, null) or public.is_staff());
create policy translations_write on public.content_translations for all to authenticated
  using (public.has_staff_role('{content_editor}')) with check (public.has_staff_role('{content_editor}'));

-- Parent resources are for signed-in adults (and staff), not the public.
create policy resources_read on public.parent_resources for select to authenticated
  using (public.is_live(status, publish_at) or public.is_staff());
create policy resources_write on public.parent_resources for all to authenticated
  using (public.has_staff_role('{content_editor,content_reviewer}'))
  with check (public.has_staff_role('{content_editor,content_reviewer}'));

create policy family_events_household on public.family_events for all to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id) and created_by = (select auth.uid()));

create policy brand_assets_read on public.brand_assets for select to anon, authenticated
  using (approval = 'approved' or public.is_staff());
create policy brand_assets_write on public.brand_assets for all to authenticated
  using (public.has_staff_role('{owner}')) with check (public.has_staff_role('{owner}'));

create policy media_jobs_staff on public.media_jobs for all to authenticated
  using (public.has_staff_role('{content_editor,content_reviewer}'))
  with check (public.has_staff_role('{content_editor,content_reviewer}'));

create policy newsletter_insert on public.newsletter_signups for insert to anon, authenticated with check (confirmed_adult);
create policy newsletter_read on public.newsletter_signups for select to authenticated using (public.has_staff_role('{owner}'));

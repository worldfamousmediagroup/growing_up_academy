-- Curriculum is data, not code: programs, courses, modules and lessons are rows
-- created in the admin control center. Every content table shares one
-- publishing workflow and a version history with rollback.

create type public.content_status as enum ('draft', 'in_review', 'scheduled', 'published', 'archived');

-- Visible to the public (and to children) only when published, or scheduled and due.
create or replace function public.is_live(status public.content_status, publish_at timestamptz)
returns boolean
language sql
stable
as $$
  select status = 'published' or (status = 'scheduled' and publish_at is not null and publish_at <= now());
$$;

-- ---------------------------------------------------------------------------
-- Programs, courses, modules, lessons
-- ---------------------------------------------------------------------------
create type public.release_state as enum ('available', 'coming_later', 'hidden');

create table public.programs (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  summary text not null default '',
  description text not null default '',
  topics text[] not null default '{}',
  campus_location text not null default '',
  accent_color text not null default '#5B2A86' check (accent_color ~ '^#[0-9A-Fa-f]{6}$'),
  release_state public.release_state not null default 'coming_later',
  requires_premium boolean not null default true,
  sort_order int not null default 0,
  status public.content_status not null default 'draft',
  publish_at timestamptz,
  current_version int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger programs_touch before update on public.programs
  for each row execute function public.touch_updated_at();

create table public.program_divisions (
  program_id uuid not null references public.programs (id) on delete cascade,
  division_id uuid not null references public.divisions (id) on delete cascade,
  primary key (program_id, division_id)
);

create table public.courses (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs (id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9-]+$'),
  title text not null,
  summary text not null default '',
  sort_order int not null default 0,
  status public.content_status not null default 'draft',
  publish_at timestamptz,
  current_version int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (program_id, slug)
);
create trigger courses_touch before update on public.courses
  for each row execute function public.touch_updated_at();

create table public.modules (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  title text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create type public.lesson_kind as enum ('story', 'activity', 'quiz', 'challenge', 'reading');

create table public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  module_id uuid references public.modules (id) on delete set null,
  slug text not null check (slug ~ '^[a-z0-9-]+$'),
  title text not null,
  summary text not null default '',
  kind public.lesson_kind not null default 'reading',
  -- Ordered content blocks: [{ "type": "paragraph" | "tip" | "question", ... }]
  body jsonb not null default '[]'::jsonb check (jsonb_typeof(body) = 'array'),
  estimated_minutes int not null default 5 check (estimated_minutes between 1 and 60),
  sort_order int not null default 0,
  is_sample boolean not null default false,
  status public.content_status not null default 'draft',
  publish_at timestamptz,
  current_version int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (course_id, slug)
);
create trigger lessons_touch before update on public.lessons
  for each row execute function public.touch_updated_at();

create table public.learning_paths (
  id uuid primary key default gen_random_uuid(),
  division_id uuid not null references public.divisions (id) on delete cascade,
  name text not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.path_steps (
  path_id uuid not null references public.learning_paths (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  sort_order int not null default 0,
  primary key (path_id, lesson_id)
);

-- ---------------------------------------------------------------------------
-- Storybooks (engine arrives in Phase Two; structure is ready now)
-- ---------------------------------------------------------------------------
create table public.storybooks (
  id uuid primary key default gen_random_uuid(),
  program_id uuid references public.programs (id) on delete set null,
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  series text not null default 'Charm School Kids: The Art of Growing Up',
  book_number int,
  title text not null,
  subtitle text not null default '',
  summary text not null default '',
  objectives text[] not null default '{}',
  amazon_url text,
  is_sample boolean not null default false,
  status public.content_status not null default 'draft',
  publish_at timestamptz,
  current_version int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger storybooks_touch before update on public.storybooks
  for each row execute function public.touch_updated_at();

create table public.storybook_pages (
  id uuid primary key default gen_random_uuid(),
  storybook_id uuid not null references public.storybooks (id) on delete cascade,
  page_number int not null,
  layout text not null default 'illustration_text',
  -- Text, speaker, narration audio, illustration and interactive layers.
  content jsonb not null default '{}'::jsonb,
  unique (storybook_id, page_number)
);

-- ---------------------------------------------------------------------------
-- Activities and quizzes (one schema, typed config per activity type)
-- ---------------------------------------------------------------------------
create type public.activity_type as enum (
  'choose_illustration', 'spot_the_mistake', 'drag_and_drop', 'match', 'order_steps',
  'true_false', 'scenario', 'table_setting', 'memory', 'reflection'
);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid references public.lessons (id) on delete cascade,
  type public.activity_type not null,
  title text not null,
  prompt text not null default '',
  config jsonb not null default '{}'::jsonb,
  sort_order int not null default 0,
  status public.content_status not null default 'draft',
  publish_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Characters and media library
-- ---------------------------------------------------------------------------
create type public.approval_state as enum ('proposed', 'approved', 'retired');

create table public.characters (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  age int,
  role text not null default 'student',
  personality text[] not null default '{}',
  growth_area text not null default '',
  biography text not null default '',
  signature_color text not null default '#5B2A86' check (signature_color ~ '^#[0-9A-Fa-f]{6}$'),
  signature_quote text,
  -- Skin tone, hair, clothing, proportions, expressions, voice: versioned in character_versions.
  appearance_state public.approval_state not null default 'proposed',
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger characters_touch before update on public.characters
  for each row execute function public.touch_updated_at();

create table public.character_versions (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references public.characters (id) on delete cascade,
  version int not null,
  appearance jsonb not null default '{}'::jsonb,
  voice_profile jsonb not null default '{}'::jsonb,
  state public.approval_state not null default 'proposed',
  approved_by uuid references auth.users (id) on delete set null,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  unique (character_id, version)
);

create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('image', 'audio', 'animation', 'video', 'document')),
  title text not null,
  storage_path text not null unique,
  alt_text text not null default '',
  transcript text,
  is_placeholder boolean not null default true,
  approval public.approval_state not null default 'proposed',
  tags text[] not null default '{}',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Campus map: buildings are rows, so new programs need no redesign.
-- ---------------------------------------------------------------------------
create table public.campus_locations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  description text not null default '',
  program_id uuid references public.programs (id) on delete set null,
  feature text check (feature in ('welcome', 'library', 'achievements', 'trophies', 'graduation')),
  map_x numeric not null check (map_x between 0 and 100),
  map_y numeric not null check (map_y between 0 and 100),
  icon text not null default 'building',
  is_visible boolean not null default true,
  sort_order int not null default 0
);

-- ---------------------------------------------------------------------------
-- Version history for every publishable item, with rollback.
-- ---------------------------------------------------------------------------
create table public.content_versions (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null check (entity_type in ('program', 'course', 'lesson', 'storybook')),
  entity_id uuid not null,
  version int not null,
  snapshot jsonb not null,
  note text not null default '',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (entity_type, entity_id, version)
);
create index content_versions_entity_idx on public.content_versions (entity_type, entity_id);

-- ---------------------------------------------------------------------------
-- Learning progress (per child, private to the household)
-- ---------------------------------------------------------------------------
create table public.lesson_progress (
  child_id uuid not null references public.child_profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  status text not null default 'started' check (status in ('started', 'completed')),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  primary key (child_id, lesson_id)
);
create index lesson_progress_household_idx on public.lesson_progress (household_id);

-- The household on a progress row must match the child's household.
create or replace function public.check_progress_household()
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
  return new;
end;
$$;
create trigger lesson_progress_household before insert or update on public.lesson_progress
  for each row execute function public.check_progress_household();

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table public.programs enable row level security;
alter table public.program_divisions enable row level security;
alter table public.courses enable row level security;
alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.learning_paths enable row level security;
alter table public.path_steps enable row level security;
alter table public.storybooks enable row level security;
alter table public.storybook_pages enable row level security;
alter table public.activities enable row level security;
alter table public.characters enable row level security;
alter table public.character_versions enable row level security;
alter table public.media_assets enable row level security;
alter table public.campus_locations enable row level security;
alter table public.content_versions enable row level security;
alter table public.lesson_progress enable row level security;

-- Published content is public; staff see and edit everything.
create policy programs_read on public.programs for select to anon, authenticated
  using ((public.is_live(status, publish_at) and release_state <> 'hidden') or public.is_staff());
create policy programs_write on public.programs for all to authenticated
  using (public.has_staff_role('{content_editor,content_reviewer}'))
  with check (public.has_staff_role('{content_editor,content_reviewer}'));

create policy program_divisions_read on public.program_divisions for select to anon, authenticated using (true);
create policy program_divisions_write on public.program_divisions for all to authenticated
  using (public.has_staff_role('{content_editor}')) with check (public.has_staff_role('{content_editor}'));

create policy courses_read on public.courses for select to anon, authenticated
  using (public.is_live(status, publish_at) or public.is_staff());
create policy courses_write on public.courses for all to authenticated
  using (public.has_staff_role('{content_editor,content_reviewer}'))
  with check (public.has_staff_role('{content_editor,content_reviewer}'));

create policy modules_read on public.modules for select to anon, authenticated using (true);
create policy modules_write on public.modules for all to authenticated
  using (public.has_staff_role('{content_editor}')) with check (public.has_staff_role('{content_editor}'));

create policy lessons_read on public.lessons for select to anon, authenticated
  using (public.is_live(status, publish_at) or public.is_staff());
create policy lessons_write on public.lessons for all to authenticated
  using (public.has_staff_role('{content_editor,content_reviewer}'))
  with check (public.has_staff_role('{content_editor,content_reviewer}'));

create policy learning_paths_read on public.learning_paths for select to anon, authenticated using (true);
create policy learning_paths_write on public.learning_paths for all to authenticated
  using (public.has_staff_role('{content_editor}')) with check (public.has_staff_role('{content_editor}'));
create policy path_steps_read on public.path_steps for select to anon, authenticated using (true);
create policy path_steps_write on public.path_steps for all to authenticated
  using (public.has_staff_role('{content_editor}')) with check (public.has_staff_role('{content_editor}'));

create policy storybooks_read on public.storybooks for select to anon, authenticated
  using (public.is_live(status, publish_at) or public.is_staff());
create policy storybooks_write on public.storybooks for all to authenticated
  using (public.has_staff_role('{content_editor,content_reviewer}'))
  with check (public.has_staff_role('{content_editor,content_reviewer}'));
create policy storybook_pages_read on public.storybook_pages for select to anon, authenticated
  using (exists (select 1 from public.storybooks b where b.id = storybook_id and (public.is_live(b.status, b.publish_at) or public.is_staff())));
create policy storybook_pages_write on public.storybook_pages for all to authenticated
  using (public.has_staff_role('{content_editor}')) with check (public.has_staff_role('{content_editor}'));

create policy activities_read on public.activities for select to anon, authenticated
  using (public.is_live(status, publish_at) or public.is_staff());
create policy activities_write on public.activities for all to authenticated
  using (public.has_staff_role('{content_editor}')) with check (public.has_staff_role('{content_editor}'));

create policy characters_read on public.characters for select to anon, authenticated using (true);
create policy characters_write on public.characters for all to authenticated
  using (public.has_staff_role('{content_editor}')) with check (public.has_staff_role('{content_editor}'));
create policy character_versions_read on public.character_versions for select to authenticated using (public.is_staff());
create policy character_versions_write on public.character_versions for all to authenticated
  using (public.has_staff_role('{content_editor}')) with check (public.has_staff_role('{content_editor}'));

create policy media_read on public.media_assets for select to anon, authenticated using (true);
create policy media_write on public.media_assets for all to authenticated
  using (public.has_staff_role('{content_editor}')) with check (public.has_staff_role('{content_editor}'));

create policy campus_read on public.campus_locations for select to anon, authenticated using (is_visible or public.is_staff());
create policy campus_write on public.campus_locations for all to authenticated
  using (public.has_staff_role('{content_editor}')) with check (public.has_staff_role('{content_editor}'));

create policy content_versions_read on public.content_versions for select to authenticated using (public.is_staff());
create policy content_versions_insert on public.content_versions for insert to authenticated
  with check (public.has_staff_role('{content_editor,content_reviewer}'));

create policy lesson_progress_select on public.lesson_progress for select to authenticated
  using (public.is_household_member(household_id) or public.has_staff_role('{support}'));
create policy lesson_progress_write on public.lesson_progress for insert to authenticated
  with check (public.is_household_member(household_id));
create policy lesson_progress_update on public.lesson_progress for update to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));

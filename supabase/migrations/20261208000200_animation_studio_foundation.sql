-- Growing Up Academy Animation Studio, Phase 2: the private production foundation.
-- See docs/studio/GUA_ANIMATION_STUDIO.md.
--
-- Rules this migration enforces:
-- * Staff only. Every table is readable and writable by the owner and the
--   `producer` role, and only in a two-step (aal2) session (has_staff_role).
-- * Nothing here holds children's or families' data, and nothing here is ever
--   shown to children. Provider API keys are NOT stored in the database: they
--   live only in the server's environment.
-- * Spending limits live in studio_budget_settings (owner changes them);
--   every cost is recorded in studio_cost_ledger.
-- * Publishing is not possible in this phase: "published" is reserved for the
--   Publishing Center (Phase 9), which requires the owner's approval.

insert into public.feature_flags (key, description, enabled)
values ('animation_studio', 'Animation Studio (Growing Up Academy TV production, staff only). Turning it off hides the Studio from every staff member.', true)
on conflict (key) do nothing;

create type public.studio_episode_status as enum (
  'concept', 'script_development', 'storyboarding', 'voice_production', 'animation',
  'editing', 'rendering', 'educational_review', 'final_approval', 'ready_to_publish', 'published'
);

create table public.studio_series (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{2,60}$'),
  title text not null check (char_length(title) between 2 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  age_min int not null default 7 check (age_min between 2 and 18),
  age_max int not null default 13 check (age_max between 2 and 18),
  animation_style text not null default '' check (char_length(animation_style) <= 1000),
  theme_song_notes text not null default '' check (char_length(theme_song_notes) <= 1000),
  opening_notes text not null default '' check (char_length(opening_notes) <= 1000),
  closing_notes text not null default '' check (char_length(closing_notes) <= 1000),
  educational_objectives text[] not null default '{}',
  production_guidelines text not null default '' check (char_length(production_guidelines) <= 4000),
  cast_character_ids uuid[] not null default '{}',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (age_min <= age_max)
);
create trigger studio_series_touch before update on public.studio_series
  for each row execute function public.touch_updated_at();

create table public.studio_seasons (
  id uuid primary key default gen_random_uuid(),
  series_id uuid not null references public.studio_series (id) on delete cascade,
  number int not null check (number between 1 and 99),
  title text not null default '' check (char_length(title) <= 120),
  description text not null default '' check (char_length(description) <= 2000),
  created_at timestamptz not null default now(),
  unique (series_id, number)
);

create table public.studio_episodes (
  id uuid primary key default gen_random_uuid(),
  series_id uuid not null references public.studio_series (id) on delete cascade,
  season_id uuid references public.studio_seasons (id) on delete set null,
  episode_number int check (episode_number between 1 and 999),
  kind text not null default 'episode' check (kind in ('episode', 'special', 'mini_series', 'character', 'holiday', 'promo', 'short', 'test')),
  title text not null check (char_length(title) between 2 and 160),
  synopsis text not null default '' check (char_length(synopsis) <= 4000),
  program_id uuid references public.programs (id) on delete set null,
  lesson_id uuid references public.lessons (id) on delete set null,
  educational_topic text not null default '' check (char_length(educational_topic) <= 300),
  educational_objectives text[] not null default '{}',
  target_seconds int not null default 240 check (target_seconds between 5 and 3600),
  cast_character_ids uuid[] not null default '{}',
  environment text not null default '' check (char_length(environment) <= 300),
  status public.studio_episode_status not null default 'concept',
  budget_cents int check (budget_cents >= 0),
  notes text not null default '' check (char_length(notes) <= 4000),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index studio_episodes_number_idx on public.studio_episodes (season_id, episode_number)
  where season_id is not null and episode_number is not null;
create index studio_episodes_series_idx on public.studio_episodes (series_id);
create trigger studio_episodes_touch before update on public.studio_episodes
  for each row execute function public.touch_updated_at();

-- No one may mark an episode published until the Publishing Center exists
-- and the owner approves the upload (Phase 9).
create or replace function public.studio_episode_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'published' and (tg_op = 'INSERT' or old.status is distinct from 'published') then
    raise exception 'Episodes are published only from the Publishing Center after the owner approves.'
      using errcode = '42501';
  end if;
  if new.status in ('final_approval', 'ready_to_publish')
     and (tg_op = 'INSERT' or old.status is distinct from new.status)
     and not public.has_staff_role('{owner}') then
    raise exception 'Only the owner gives final approval.' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger studio_episodes_guard before insert or update on public.studio_episodes
  for each row execute function public.studio_episode_guard();

create table public.studio_assets (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 160),
  category text not null check (category in (
    'character_model', 'character_reference', 'character_voice', 'animation', 'expression', 'clothing', 'accessory',
    'environment', 'building', 'furniture', 'prop', 'lighting_preset', 'camera_preset', 'music', 'sound_effect',
    'storyboard', 'script', 'generated_scene', 'episode', 'thumbnail', 'marketing', 'visual_reference', 'other')),
  version int not null default 1 check (version >= 1),
  source text not null default '' check (char_length(source) <= 500),
  provider text not null default 'manual' check (char_length(provider) <= 80),
  license text not null default '' check (char_length(license) <= 1000),
  commercial_use boolean not null default false,
  approval public.approval_state not null default 'proposed',
  storage_path text check (char_length(storage_path) <= 500),
  tags text[] not null default '{}',
  episode_id uuid references public.studio_episodes (id) on delete set null,
  character_id uuid references public.characters (id) on delete set null,
  cost_cents int check (cost_cents >= 0),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index studio_assets_category_idx on public.studio_assets (category);
create trigger studio_assets_touch before update on public.studio_assets
  for each row execute function public.touch_updated_at();

-- Long-running work (AI generation, Blender renders, assembly) is a job that
-- a worker picks up. Workers arrive in Phases 4 and 5; this phase records jobs.
create table public.studio_jobs (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid references public.studio_episodes (id) on delete cascade,
  label text not null check (char_length(label) between 2 and 200),
  kind text not null check (kind in ('script', 'storyboard', 'image', 'video', 'voice', 'music', 'sound', 'lip_sync', 'blender_render', 'assembly', 'captions', 'thumbnail', 'short')),
  provider text not null default 'manual' check (char_length(provider) <= 80),
  status text not null default 'awaiting_approval' check (status in ('awaiting_approval', 'queued', 'running', 'succeeded', 'failed', 'cancelled')),
  progress int not null default 0 check (progress between 0 and 100),
  estimated_cost_cents int check (estimated_cost_cents >= 0),
  actual_cost_cents int check (actual_cost_cents >= 0),
  error text check (char_length(error) <= 2000),
  params jsonb not null default '{}'::jsonb,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index studio_jobs_status_idx on public.studio_jobs (status, created_at desc);
create trigger studio_jobs_touch before update on public.studio_jobs
  for each row execute function public.touch_updated_at();

-- One row: the owner's spending limits, in cents. Null means "no limit".
create table public.studio_budget_settings (
  id boolean primary key default true check (id),
  daily_cents int check (daily_cents >= 0),
  weekly_cents int check (weekly_cents >= 0),
  monthly_cents int check (monthly_cents >= 0),
  per_episode_cents int check (per_episode_cents >= 0),
  per_job_cents int check (per_job_cents >= 0),
  ask_above_cents int check (ask_above_cents >= 0),
  updated_by uuid references auth.users (id) on delete set null,
  updated_at timestamptz not null default now()
);
create trigger studio_budget_settings_touch before update on public.studio_budget_settings
  for each row execute function public.touch_updated_at();
-- Jay's approved starting cap (decision 5): $150 a month until the test scene is approved.
insert into public.studio_budget_settings (monthly_cents, daily_cents, per_job_cents, ask_above_cents)
values (15000, 3000, 1000, 500);

create table public.studio_cost_ledger (
  id uuid primary key default gen_random_uuid(),
  occurred_at timestamptz not null default now(),
  category text not null check (category in ('script', 'image', 'video', 'voice', 'music', 'sound', 'render', 'storage', 'bandwidth', 'subscription', 'other')),
  provider text not null check (char_length(provider) between 1 and 80),
  description text not null default '' check (char_length(description) <= 500),
  amount_cents int not null check (amount_cents >= 0),
  episode_id uuid references public.studio_episodes (id) on delete set null,
  job_id uuid references public.studio_jobs (id) on delete set null,
  created_by uuid references auth.users (id) on delete set null
);
create index studio_cost_ledger_time_idx on public.studio_cost_ledger (occurred_at desc);

-- The AI Director conversation. Production material only: never child data.
create table public.studio_director_messages (
  id uuid primary key default gen_random_uuid(),
  episode_id uuid references public.studio_episodes (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) between 1 and 60000),
  model text,
  input_tokens int,
  output_tokens int,
  cost_cents int,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create index studio_director_messages_idx on public.studio_director_messages (episode_id, created_at);

-- Access: owner and producers only, in a two-step session. The cost ledger is
-- append-only for producers (no edits or deletes); budget settings are owner-only to change.
do $$
declare t text;
begin
  foreach t in array array['studio_series', 'studio_seasons', 'studio_episodes', 'studio_assets', 'studio_jobs', 'studio_director_messages']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.has_staff_role(''{producer}'')) with check (public.has_staff_role(''{producer}''))', t || '_staff', t);
  end loop;
end $$;

alter table public.studio_cost_ledger enable row level security;
create policy studio_cost_ledger_read on public.studio_cost_ledger for select to authenticated
  using (public.has_staff_role('{producer}'));
create policy studio_cost_ledger_add on public.studio_cost_ledger for insert to authenticated
  with check (public.has_staff_role('{producer}'));
create policy studio_cost_ledger_owner on public.studio_cost_ledger for update to authenticated
  using (public.has_staff_role('{owner}')) with check (public.has_staff_role('{owner}'));

alter table public.studio_budget_settings enable row level security;
create policy studio_budget_read on public.studio_budget_settings for select to authenticated
  using (public.has_staff_role('{producer}'));
create policy studio_budget_owner on public.studio_budget_settings for update to authenticated
  using (public.has_staff_role('{owner}')) with check (public.has_staff_role('{owner}'));

-- ---------------------------------------------------------------------------
-- The first series (master prompt section 37) and its proposed Season One.
-- Synopses are working pitches for Jay's review, not approved scripts.
-- ---------------------------------------------------------------------------
insert into public.studio_series (slug, title, description, age_min, age_max, animation_style, educational_objectives, production_guidelines, cast_character_ids)
values (
  'the-charm-crew',
  'Growing Up Academy: The Charm Crew',
  'The Charm Crew learn practical life skills through funny, heartfelt adventures at Growing Up Academy.',
  7, 13,
  'Premium cinematic 3D animation: soft rounded original characters, expressive eyes, detailed hair, warm sunlight, soft shadows, gentle depth of field, rich colorful environments. Never blocky, game-like or slideshow. See design/references/tv-visual-reference.png.',
  array['Kindness', 'Generosity', 'Sharing', 'Respect', 'Responsibility', 'Confidence', 'Independence', 'Emotional awareness', 'Financial literacy', 'Leadership', 'Healthy friendships', 'Personal boundaries', 'Safety', 'Inclusion'],
  'Entertaining first: humor, conflict, adventure and a satisfying ending; the lesson comes through the story, never a lecture. Characters are never mocked for their growth areas. Every Ability characters are shown with respect; disability is never a flaw to fix. No manipulative engagement, no excessive stimulation, no advertising to children. Human approval before anything is published.',
  coalesce((select array_agg(id order by sort_order) from public.characters where slug in ('jordan', 'maya', 'cameron', 'sofia', 'elijah', 'ms-grace')), '{}')
);

insert into public.studio_seasons (series_id, number, title, description)
select id, 1, 'Season One', 'Twelve 3 to 5 minute episodes, one life skill each, ending at graduation.'
from public.studio_series where slug = 'the-charm-crew';

insert into public.studio_episodes (series_id, season_id, episode_number, title, synopsis, educational_topic, target_seconds, environment, program_id)
select s.id, se.id, e.n, e.title, e.synopsis, e.topic, 240, e.place,
       (select id from public.programs where slug = e.program)
from public.studio_series s
join public.studio_seasons se on se.series_id = s.id and se.number = 1
cross join (values
  (1, 'The Power of Sharing', 'Pilot. Cameron gets the new team ball first and will not give anyone a turn, so the recess game falls apart. Ms. Grace lets him notice that a ball game is no fun alone, and his first grudging pass turns into the best game of the year.', 'Sharing, taking turns and generosity', 'Academy playground', 'charm-school'),
  (2, 'Manners Matter', 'Working pitch: a visiting guest arrives and the Crew discover small courtesies change how a whole day goes.', 'Everyday manners', 'Academy hallway', 'charm-school'),
  (3, 'A Seat at the Table', 'Working pitch: a special dinner, a new student left out, and the Crew learn table manners are really about making room for others.', 'Table manners and inclusion', 'Academy restaurant', 'charm-school'),
  (4, 'The Little Lie That Got Bigger', 'Working pitch: one small fib to avoid trouble snowballs until telling the truth is the only way out.', 'Honesty', 'Classroom and playground', 'emotional-intelligence'),
  (5, 'My First Business', 'Working pitch: a lemonade stand teaches costs, customers and teamwork.', 'Starting a small business', 'Neighborhood', 'young-entrepreneurs'),
  (6, 'Where Did My Money Go?', 'Working pitch: birthday money disappears on small things and the Crew learn to plan.', 'Spending, saving and budgeting', 'Grocery store', 'money-masters'),
  (7, 'Learning to Control My Anger', 'Working pitch: a lost game and a big feeling; finding calm before reacting.', 'Managing anger', 'Sports field', 'emotional-intelligence'),
  (8, 'The Power of Saying No', 'Working pitch: friends push a risky dare; saying no kindly and firmly.', 'Boundaries and peer pressure', 'Park', 'safety-and-awareness'),
  (9, 'Being a Good Friend', 'Working pitch: a misunderstanding between friends and how listening fixes it.', 'Friendship', 'Academy courtyard', 'friendships-and-relationships'),
  (10, 'A True Leader', 'Working pitch: leading a class project means serving the team, not bossing it.', 'Leadership', 'Classroom', 'leadership-academy'),
  (11, 'Being Thankful', 'Working pitch: a community dinner shows the Crew how much others do for them.', 'Gratitude', 'Family home', 'community-and-compassion'),
  (12, 'The Road to Graduation', 'Working pitch: season finale; each character shows how they have grown.', 'Growth and reflection', 'Graduation ceremony', 'charm-school')
) as e(n, title, synopsis, topic, place, program)
where s.slug = 'the-charm-crew';

update public.studio_episodes e
set cast_character_ids = coalesce((select array_agg(id order by sort_order) from public.characters where slug in ('jordan', 'maya', 'cameron', 'sofia', 'ms-grace')), '{}'),
    educational_objectives = array['Understanding generosity', 'Learning to share', 'Overcoming selfishness', 'Taking turns', 'Considering other people''s feelings', 'Respecting personal boundaries']
where e.title = 'The Power of Sharing';

insert into public.studio_assets (name, category, source, provider, license, commercial_use, approval, storage_path, tags)
values ('Growing Up Academy TV visual quality reference', 'visual_reference', 'Supplied by Jay with the Animation Studio master prompt, 2026-12-07', 'owner',
        'Reference for quality, lighting and finish only. Not a design to copy and not used in episodes.', false, 'approved',
        'design/references/tv-visual-reference.png', array['reference', 'lighting', 'style']);

-- Restricted child sessions.
--
-- Before this migration, child mode ran on the parent's own sign-in: the device
-- kept the parent's session and a signed cookie naming the child. Now opening
-- child mode signs the parent out on that device and leaves only a random
-- child token. The token can do exactly what a child may do, through the
-- functions below, and nothing else: it cannot read household settings,
-- billing, other children, or approve anything.
--
-- Only a hash of the token is stored. Sessions end after 12 hours, when the
-- parent leaves child mode, or when consent is revoked.

create table public.child_device_sessions (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null unique,
  child_id uuid not null references public.child_profiles (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  opened_by uuid references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '12 hours',
  revoked_at timestamptz
);
create index child_device_sessions_child_idx on public.child_device_sessions (child_id);
create index child_device_sessions_household_idx on public.child_device_sessions (household_id);

alter table public.child_device_sessions enable row level security;

-- Parents can see and end their own household's child sessions. Nobody can
-- insert directly: sessions are opened through child_session_open().
create policy child_device_sessions_select on public.child_device_sessions for select to authenticated
  using (public.is_household_member(household_id));
create policy child_device_sessions_revoke on public.child_device_sessions for update to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));
revoke insert, update, delete on public.child_device_sessions from anon, authenticated;
grant update (revoked_at) on public.child_device_sessions to authenticated;

create or replace function public.child_token_hash(token text)
returns text
language sql
immutable
set search_path = ''
as $$
  select encode(extensions.digest(convert_to(token, 'UTF8'), 'sha256'), 'hex');
$$;

-- The child a token belongs to, or null when the token is unknown, ended,
-- expired, or the household's consent has been revoked. Not callable directly.
create or replace function public.child_session_child(token text)
returns public.child_profiles
language sql
stable
security definer
set search_path = ''
as $$
  select c.*
  from public.child_device_sessions s
  join public.child_profiles c on c.id = s.child_id and c.household_id = s.household_id
  where s.token_hash = public.child_token_hash(token)
    and s.revoked_at is null
    and s.expires_at > now()
    and public.has_active_consent(s.household_id)
  limit 1;
$$;
revoke all on function public.child_session_child(text) from public, anon, authenticated;

-- A signed-in parent opens child mode for one of their children.
create or replace function public.child_session_open(child uuid)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  target public.child_profiles;
  token text;
begin
  select * into target from public.child_profiles where id = child;
  if target.id is null or not public.is_household_member(target.household_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if not public.has_active_consent(target.household_id) then
    raise exception 'consent required' using errcode = '42501';
  end if;
  token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.child_device_sessions (token_hash, child_id, household_id, opened_by)
  values (public.child_token_hash(token), target.id, target.household_id, (select auth.uid()));
  return token;
end;
$$;
revoke all on function public.child_session_open(uuid) from public, anon;
grant execute on function public.child_session_open(uuid) to authenticated;

-- Ends a child session. Holding the token is enough to end it.
create or replace function public.child_session_close(token text)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update public.child_device_sessions set revoked_at = now()
  where token_hash = public.child_token_hash(token) and revoked_at is null;
$$;
revoke all on function public.child_session_close(text) from public;
grant execute on function public.child_session_close(text) to anon, authenticated;

-- What the student area shows about the child: nickname, avatar, division and
-- whether the family has premium programs. No birth year, no household details.
create or replace function public.child_me(token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', c.id,
    'nickname', c.nickname,
    'avatar', c.avatar,
    'interests', to_jsonb(c.interests),
    'division', (select jsonb_build_object('slug', d.slug, 'name', d.name, 'tagline', d.tagline, 'theme', d.theme)
                 from public.divisions d where d.id = c.division_id),
    'premium', public.household_has_entitlement(c.household_id, 'premium_programs')
  )
  from public.child_session_child(token) c
  where c.id is not null;
$$;

create or replace function public.child_progress(token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('lesson_id', p.lesson_id, 'status', p.status)), '[]'::jsonb)
  from public.child_session_child(token) c
  join public.lesson_progress p on p.child_id = c.id;
$$;

-- Records that a lesson was opened or finished. Only live lessons, and premium
-- lessons only when the family has them. Returns false when not allowed.
create or replace function public.child_mark_lesson(token text, lesson uuid, finished boolean)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c public.child_profiles;
  premium_needed boolean;
begin
  c := public.child_session_child(token);
  if c.id is null then return false; end if;
  select coalesce(p.requires_premium, false) into premium_needed
  from public.lessons l
  join public.courses co on co.id = l.course_id
  join public.programs p on p.id = co.program_id
  where l.id = lesson and public.is_live(l.status, l.publish_at) and public.is_live(p.status, p.publish_at);
  if not found then return false; end if;
  if premium_needed and not public.household_has_entitlement(c.household_id, 'premium_programs') then
    return false;
  end if;
  insert into public.lesson_progress (child_id, lesson_id, household_id, status, completed_at)
  values (c.id, lesson, c.household_id, case when finished then 'completed' else 'started' end, case when finished then now() end)
  on conflict (child_id, lesson_id) do update
    set status = case when excluded.status = 'completed' or public.lesson_progress.status = 'completed' then 'completed' else 'started' end,
        completed_at = coalesce(public.lesson_progress.completed_at, excluded.completed_at);
  return true;
end;
$$;

create or replace function public.child_submissions(token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', s.id, 'achievement_id', s.achievement_id, 'status', s.status, 'parent_feedback', s.parent_feedback)), '[]'::jsonb)
  from public.child_session_child(token) c
  join public.achievement_submissions s on s.child_id = c.id;
$$;

create or replace function public.child_start_achievement(token text, achievement uuid)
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
  if not exists (select 1 from public.achievements a where a.id = achievement and public.is_live(a.status, a.publish_at)) then
    return false;
  end if;
  insert into public.achievement_submissions (child_id, household_id, achievement_id, status)
  values (c.id, c.household_id, achievement, 'in_progress')
  on conflict (child_id, achievement_id) do nothing;
  return true;
end;
$$;

-- A child can send a challenge to their grown-up. Approving stays a parent action.
create or replace function public.child_send_for_review(token text, submission uuid, reflection text)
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
  update public.achievement_submissions
    set status = 'ready_for_review', child_reflection = nullif(left(btrim(reflection), 500), '')
  where id = submission and child_id = c.id and status in ('not_started', 'in_progress', 'more_practice');
  return found;
end;
$$;

create or replace function public.child_trophies(token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'badges', coalesce((select jsonb_agg(jsonb_build_object('awarded_at', a.awarded_at, 'name', b.name, 'signature_color', b.signature_color) order by a.awarded_at)
               from public.badge_awards a join public.badges b on b.id = a.badge_id where a.child_id = c.id), '[]'::jsonb),
    'levels', coalesce((select jsonb_agg(jsonb_build_object('awarded_at', a.awarded_at, 'name', l.name, 'title', l.title) order by a.awarded_at)
               from public.level_awards a join public.levels l on l.id = a.level_id where a.child_id = c.id), '[]'::jsonb)
  )
  from public.child_session_child(token) c
  where c.id is not null;
$$;

do $$
declare fn text;
begin
  foreach fn in array array[
    'child_me(text)', 'child_progress(text)', 'child_mark_lesson(text,uuid,boolean)',
    'child_submissions(text)', 'child_start_achievement(text,uuid)',
    'child_send_for_review(text,uuid,text)', 'child_trophies(text)'
  ] loop
    execute format('revoke all on function public.%s from public', fn);
    execute format('grant execute on function public.%s to anon, authenticated', fn);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Rate limiting
-- ---------------------------------------------------------------------------
-- Fixed-window counters for sign-in, sign-up, password reset, contact and
-- leaving child mode. Keys are hashes made on the server (action plus IP or
-- email), so no address is stored. Only the service role can use this.

create table public.rate_limit_hits (
  key text not null,
  window_start timestamptz not null,
  hits int not null default 0,
  primary key (key, window_start)
);
alter table public.rate_limit_hits enable row level security;
revoke all on public.rate_limit_hits from anon, authenticated;

create or replace function public.rate_limit_take(bucket text, max_hits int, window_seconds int)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  start timestamptz := to_timestamp(floor(extract(epoch from now()) / window_seconds) * window_seconds);
  total int;
begin
  insert into public.rate_limit_hits (key, window_start, hits) values (bucket, start, 1)
  on conflict (key, window_start) do update set hits = public.rate_limit_hits.hits + 1
  returning hits into total;
  -- Old windows are cleared now and then, so the table stays small.
  if random() < 0.01 then
    delete from public.rate_limit_hits where window_start < now() - interval '1 day';
  end if;
  return total <= max_hits;
end;
$$;
revoke all on function public.rate_limit_take(text, int, int) from public, anon, authenticated;
grant execute on function public.rate_limit_take(text, int, int) to service_role;

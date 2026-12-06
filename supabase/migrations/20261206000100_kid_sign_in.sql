-- Kid sign-in (Jay's approval, 2026-12-06).
--
-- A child signs in on their own with the family code and a 4-picture code
-- that a parent sets. It opens the same restricted child session that child
-- mode uses (child_device_sessions), so there is no second login system and
-- no new child data: no email, username or password for the child.
--
-- * Off for every child until a parent turns it on.
-- * Only a bcrypt hash of the picture code is stored, in a table nobody can
--   read directly.
-- * 5 wrong picture codes lock that child's sign-in for 15 minutes.
-- * Works only while the household's parental consent is active.
-- * Every try is logged for the parent (no device or network details).

-- The 12 pictures a code is made from, in grid order.
create or replace function public.kid_pictures()
returns text[]
language sql
immutable
set search_path = ''
as $$
  select array['star','apple','rocket','cat','dog','sun','flower','ball','car','fish','tree','moon'];
$$;

-- "star-apple-rocket-cat": exactly 4 pictures from the set (repeats allowed).
create or replace function public.kid_picture_code_valid(code text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select code is not null
    and array_length(string_to_array(code, '-'), 1) = 4
    and string_to_array(code, '-') <@ public.kid_pictures();
$$;

alter table public.households add column family_code text unique
  check (family_code is null or family_code ~ '^[A-Z]{4,6}-[0-9]{4}$');

alter table public.child_device_sessions add column opened_via text not null default 'parent'
  check (opened_via in ('parent', 'kid'));

create table public.child_sign_in (
  child_id uuid primary key references public.child_profiles (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  enabled boolean not null default false,
  code_hash text,
  failures int not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.child_sign_in enable row level security;
-- No policies: only the functions below touch it.
revoke all on public.child_sign_in from anon, authenticated;

create table public.child_sign_in_events (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.child_profiles (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  succeeded boolean not null,
  locked boolean not null default false,
  created_at timestamptz not null default now()
);
create index child_sign_in_events_child_idx on public.child_sign_in_events (child_id, created_at desc);
alter table public.child_sign_in_events enable row level security;
create policy child_sign_in_events_select on public.child_sign_in_events for select to authenticated
  using (public.is_household_member(household_id));
revoke insert, update, delete on public.child_sign_in_events from anon, authenticated;
grant select on public.child_sign_in_events to authenticated;

-- A new random family code such as SUNNY-4821.
create or replace function public.kid_new_family_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  words text[] := array['SUNNY','STAR','HAPPY','BRAVE','KIND','SMART','BRIGHT','GOLD','BLUE','JOLLY','LUCKY','COZY','SWIFT','CLEVER','MERRY','PEPPY'];
  candidate text;
begin
  loop
    candidate := words[1 + floor(random() * array_length(words, 1))::int]
      || '-' || lpad((floor(random() * 10000))::int::text, 4, '0');
    exit when not exists (select 1 from public.households where family_code = candidate);
  end loop;
  return candidate;
end;
$$;
revoke all on function public.kid_new_family_code() from public, anon, authenticated;

-- Parent: the household's family code, made on first use. renew = true makes a new one.
create or replace function public.household_family_code(renew boolean default false)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  house uuid;
  code text;
begin
  select household_id into house from public.household_members where user_id = (select auth.uid()) limit 1;
  if house is null then raise exception 'not allowed' using errcode = '42501'; end if;
  select family_code into code from public.households where id = house;
  if code is null or renew then
    code := public.kid_new_family_code();
    update public.households set family_code = code where id = house;
  end if;
  return code;
end;
$$;
revoke all on function public.household_family_code(boolean) from public, anon;
grant execute on function public.household_family_code(boolean) to authenticated;

-- Parent: turn kid sign-in on or off and, optionally, set a new picture code.
create or replace function public.child_kid_sign_in_set(child uuid, turn_on boolean, pictures text default null)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  target public.child_profiles;
begin
  select * into target from public.child_profiles where id = child;
  if target.id is null or not public.is_household_member(target.household_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if pictures is not null and not public.kid_picture_code_valid(pictures) then
    raise exception 'picture code must be 4 pictures' using errcode = '22023';
  end if;
  insert into public.child_sign_in (child_id, household_id, enabled, code_hash)
  values (target.id, target.household_id, false, null)
  on conflict (child_id) do nothing;
  update public.child_sign_in s
    set code_hash = coalesce(case when pictures is not null then extensions.crypt(pictures, extensions.gen_salt('bf', 8)) end, s.code_hash),
        failures = case when pictures is not null then 0 else s.failures end,
        locked_until = case when pictures is not null then null else s.locked_until end,
        updated_at = now()
  where s.child_id = target.id;
  -- It can only be on once a picture code exists.
  update public.child_sign_in s set enabled = turn_on and s.code_hash is not null where s.child_id = target.id;
  if not turn_on then
    -- Turning it off ends sessions the child opened themselves.
    update public.child_device_sessions set revoked_at = now()
    where child_id = target.id and opened_via = 'kid' and revoked_at is null;
  end if;
end;
$$;
revoke all on function public.child_kid_sign_in_set(uuid, boolean, text) from public, anon;
grant execute on function public.child_kid_sign_in_set(uuid, boolean, text) to authenticated;

-- Parent: whether kid sign-in is on, has a code, or is locked right now.
create or replace function public.child_kid_sign_in_state(child uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  target public.child_profiles;
  s public.child_sign_in;
begin
  select * into target from public.child_profiles where id = child;
  if target.id is null or not public.is_household_member(target.household_id) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  select * into s from public.child_sign_in where child_id = target.id;
  return jsonb_build_object(
    'enabled', coalesce(s.enabled, false),
    'has_code', s.code_hash is not null,
    'locked_until', case when s.locked_until > now() then s.locked_until end
  );
end;
$$;
revoke all on function public.child_kid_sign_in_state(uuid) from public, anon;
grant execute on function public.child_kid_sign_in_state(uuid) to authenticated;

-- Device: the children of the family with this code who can sign in on their own.
-- Nickname and avatar only. Empty when the code is unknown or consent is not active.
create or replace function public.kid_family_children(code text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'nickname', c.nickname, 'avatar', c.avatar) order by c.created_at), '[]'::jsonb)
  from public.households h
  join public.child_profiles c on c.household_id = h.id
  join public.child_sign_in s on s.child_id = c.id and s.enabled and s.code_hash is not null
  where h.family_code = upper(trim(code))
    and public.has_active_consent(h.id);
$$;
revoke all on function public.kid_family_children(text) from public;
grant execute on function public.kid_family_children(text) to anon, authenticated;

-- Device: sign a child in. Returns {"token": ...} or {"error": "wrong" | "locked" | "unavailable"}.
create or replace function public.kid_sign_in(code text, child uuid, pictures text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  target public.child_profiles;
  s public.child_sign_in;
  token text;
begin
  select c.* into target
  from public.child_profiles c
  join public.households h on h.id = c.household_id
  where c.id = child and h.family_code = upper(trim(code));
  if target.id is null or not public.has_active_consent(target.household_id) then
    return jsonb_build_object('error', 'unavailable');
  end if;
  select * into s from public.child_sign_in where child_id = target.id for update;
  if s.child_id is null or not s.enabled or s.code_hash is null then
    return jsonb_build_object('error', 'unavailable');
  end if;
  if s.locked_until is not null and s.locked_until > now() then
    return jsonb_build_object('error', 'locked');
  end if;
  if not public.kid_picture_code_valid(pictures) or extensions.crypt(pictures, s.code_hash) <> s.code_hash then
    if s.failures + 1 >= 5 then
      update public.child_sign_in set failures = 0, locked_until = now() + interval '15 minutes' where child_id = target.id;
      insert into public.child_sign_in_events (child_id, household_id, succeeded, locked) values (target.id, target.household_id, false, true);
      return jsonb_build_object('error', 'locked');
    end if;
    update public.child_sign_in set failures = s.failures + 1 where child_id = target.id;
    insert into public.child_sign_in_events (child_id, household_id, succeeded) values (target.id, target.household_id, false);
    return jsonb_build_object('error', 'wrong');
  end if;
  update public.child_sign_in set failures = 0, locked_until = null where child_id = target.id;
  insert into public.child_sign_in_events (child_id, household_id, succeeded) values (target.id, target.household_id, true);
  token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.child_device_sessions (token_hash, child_id, household_id, opened_by, opened_via)
  values (public.child_token_hash(token), target.id, target.household_id, null, 'kid');
  return jsonb_build_object('token', token);
end;
$$;
revoke all on function public.kid_sign_in(text, uuid, text) from public;
grant execute on function public.kid_sign_in(text, uuid, text) to anon, authenticated;

-- Device: whether this child session was opened by the child (so "Switch kid"
-- may end it without a grown-up's password).
create or replace function public.child_session_via(token text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select s.opened_via from public.child_device_sessions s
  where s.token_hash = public.child_token_hash(token) and s.revoked_at is null and s.expires_at > now();
$$;
revoke all on function public.child_session_via(text) from public;
grant execute on function public.child_session_via(text) to anon, authenticated;

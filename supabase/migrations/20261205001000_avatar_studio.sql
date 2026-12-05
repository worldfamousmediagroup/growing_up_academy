-- Academy World Phase Three: the Avatar Studio.
-- A child can change their own avatar from preset parts (no uploads, no
-- photos), in 3D or on the My Settings page. It is the same avatar the
-- grown-up sets in the parent area (child_profiles.avatar): one record.
-- Every hair style and accessory is open to every child (Jay, 2026-12-04).

-- The allowed parts. Must match AVATAR_OPTIONS in src/lib/avatars.ts (a unit test checks).
create or replace function public.avatar_parts()
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select '{
    "look": ["boy", "girl"],
    "skin": ["#F6D7C3", "#EDB98A", "#D08B5B", "#AE5D29", "#7A4321", "#4A2A16"],
    "hair": ["short", "fade", "waves", "curly", "locs", "cornrows", "spiky", "buzz", "none", "long", "ponytail", "puffs", "braids", "afro", "bun", "bob", "pigtails"],
    "hairColor": ["#2B1B12", "#5A3720", "#A0652A", "#D9A441", "#B8442B", "#1F2A44"],
    "outfit": ["#4B2A7B", "#2E9C93", "#E8735A", "#3D7DD8", "#5FA84D", "#D9A441"],
    "accessory": ["none", "glasses", "cap", "headphones", "bow", "headband"]
  }'::jsonb
$$;

-- True when every part is present, is a string and is one of the allowed values, and nothing else is there.
create or replace function public.avatar_is_valid(avatar jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(avatar) = 'object'
    and (select count(*) from jsonb_object_keys(avatar)) = 6
    and not exists (
      select 1
      from jsonb_each(public.avatar_parts()) p(part, allowed)
      where jsonb_typeof(avatar -> p.part) is distinct from 'string'
         or not (p.allowed ? (avatar ->> p.part))
    )
$$;

create or replace function public.child_set_avatar(token text, avatar jsonb)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  kid public.child_profiles;
begin
  select * into kid from public.child_session_child(token);
  if kid.id is null or not public.avatar_is_valid(avatar) then
    return false;
  end if;
  update public.child_profiles set avatar = child_set_avatar.avatar where id = kid.id;
  return true;
end;
$$;
revoke all on function public.child_set_avatar(text, jsonb) from public;
grant execute on function public.child_set_avatar(text, jsonb) to anon, authenticated;

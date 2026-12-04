-- My Growth Journey, Phase Two: caregiver invites.
--
-- A parent invites a grandparent, sitter or other helper by sharing a link
-- (copied, or sent from the parent's own email app: no email service is used).
-- The invite is bound to one email address, expires after 7 days and can be
-- used once. An accepted caregiver is NOT a household member: they see only
-- the children and the parts the parent ticked (progress, plan, approving
-- challenges), never onboarding answers, billing, consent or settings.
-- The parent can remove a caregiver at any time; a caregiver can leave.

create table public.household_invites (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete cascade,
  email text not null check (char_length(email) <= 254 and email = lower(email) and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  relationship text not null default 'caregiver' check (relationship in (
    'parent', 'guardian', 'grandparent', 'foster_parent', 'step_parent', 'other_relative', 'caregiver', 'other')),
  child_ids uuid[] not null check (cardinality(child_ids) between 1 and 10),
  permissions text[] not null check (cardinality(permissions) between 1 and 3
    and permissions <@ array['see_progress', 'see_plan', 'approve_challenges']),
  token_hash text not null unique,
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  accepted_by uuid references auth.users (id) on delete set null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index household_invites_household_idx on public.household_invites (household_id, created_at desc);

create table public.household_caregivers (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  invite_id uuid references public.household_invites (id) on delete set null,
  relationship text not null default 'caregiver',
  child_ids uuid[] not null check (cardinality(child_ids) between 1 and 10),
  permissions text[] not null check (cardinality(permissions) between 1 and 3
    and permissions <@ array['see_progress', 'see_plan', 'approve_challenges']),
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique (household_id, user_id)
);
create index household_caregivers_user_idx on public.household_caregivers (user_id) where revoked_at is null;

alter table public.household_invites enable row level security;
alter table public.household_caregivers enable row level security;

-- Household adults see their invites and caregivers; a caregiver sees their own
-- rows. Every change goes through the functions below.
create policy household_invites_read on public.household_invites for select to authenticated
  using (public.is_household_member(household_id));
create policy household_caregivers_read on public.household_caregivers for select to authenticated
  using (public.is_household_member(household_id) or user_id = (select auth.uid()));

grant select on public.household_invites, public.household_caregivers to authenticated;

-- True when the signed-in user is an active caregiver for this child with this permission.
create or replace function public.caregiver_can(p_child uuid, p_permission text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.household_caregivers c
    join public.child_profiles ch on ch.id = p_child and ch.household_id = c.household_id
    where c.user_id = (select auth.uid()) and c.revoked_at is null
      and p_child = any (c.child_ids) and p_permission = any (c.permissions)
  );
$$;
revoke execute on function public.caregiver_can(uuid, text) from public, anon;
grant execute on function public.caregiver_can(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Invites
-- ---------------------------------------------------------------------------
create or replace function public.create_household_invite(p_email text, p_relationship text, p_children uuid[], p_permissions text[])
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  hh uuid;
  token text;
  clean_email text := lower(trim(p_email));
  kids uuid[];
begin
  select m.household_id into hh from public.household_members m where m.user_id = me order by m.created_at limit 1;
  if hh is null then
    raise exception 'not a household adult' using errcode = '42501';
  end if;
  select array_agg(distinct c.id) into kids from public.child_profiles c where c.household_id = hh and c.id = any (p_children);
  if kids is null or cardinality(kids) <> cardinality(array(select distinct unnest(p_children))) then
    raise exception 'choose children from your own family' using errcode = '22023';
  end if;
  if clean_email = (select lower(u.email) from auth.users u where u.id = me)
     or exists (select 1 from public.household_members m join auth.users u on u.id = m.user_id where m.household_id = hh and lower(u.email) = clean_email) then
    raise exception 'already in this family' using errcode = '22023';
  end if;
  if (select count(*) from public.household_invites i where i.household_id = hh and i.accepted_at is null and i.revoked_at is null and i.expires_at > now()) >= 10 then
    raise exception 'too many open invites' using errcode = '54000';
  end if;
  -- One open invite per address: a new one replaces the old link.
  update public.household_invites set revoked_at = now()
    where household_id = hh and email = clean_email and accepted_at is null and revoked_at is null;
  token := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.household_invites (household_id, created_by, email, relationship, child_ids, permissions, token_hash)
  values (hh, me, clean_email, coalesce(p_relationship, 'caregiver'), kids,
          array(select distinct unnest(p_permissions) order by 1), encode(extensions.digest(convert_to(token, 'UTF8'), 'sha256'), 'hex'));
  perform public.log_audit('household.invite_created', 'household', hh::text, jsonb_build_object('children', cardinality(kids), 'permissions', p_permissions));
  return token;
end;
$$;
revoke execute on function public.create_household_invite(text, text, uuid[], text[]) from public, anon;
grant execute on function public.create_household_invite(text, text, uuid[], text[]) to authenticated;

create or replace function public.revoke_household_invite(p_invite uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  hh uuid;
begin
  update public.household_invites i set revoked_at = now()
    where i.id = p_invite and i.accepted_at is null and i.revoked_at is null and public.is_household_member(i.household_id)
    returning i.household_id into hh;
  if hh is not null then
    perform public.log_audit('household.invite_revoked', 'household', hh::text, jsonb_build_object('invite', p_invite));
  end if;
end;
$$;
revoke execute on function public.revoke_household_invite(uuid) from public, anon;
grant execute on function public.revoke_household_invite(uuid) to authenticated;

-- What the invite page may show before and after sign-in: who invited, never
-- the children's names, and whether the link still works.
create or replace function public.invite_preview(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'inviter', coalesce((select p.display_name from public.adult_profiles p where p.user_id = i.created_by), 'A parent'),
    'relationship', i.relationship,
    'children', cardinality(i.child_ids),
    'permissions', to_jsonb(i.permissions),
    'email_hint', left(i.email, 2) || '•••' || substring(i.email from position('@' in i.email)),
    'status', case
      when i.revoked_at is not null then 'revoked'
      when i.accepted_at is not null then 'used'
      when i.expires_at <= now() then 'expired'
      else 'open' end)
  from public.household_invites i
  where p_token ~ '^[a-f0-9]{48}$'
    and i.token_hash = encode(extensions.digest(convert_to(p_token, 'UTF8'), 'sha256'), 'hex');
$$;
revoke execute on function public.invite_preview(text) from public;
grant execute on function public.invite_preview(text) to anon, authenticated;

create or replace function public.accept_household_invite(p_token text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  my_email text;
  inv public.household_invites;
begin
  if me is null then
    raise exception 'sign in first' using errcode = '42501';
  end if;
  select * into inv from public.household_invites i
    where p_token ~ '^[a-f0-9]{48}$'
      and i.token_hash = encode(extensions.digest(convert_to(p_token, 'UTF8'), 'sha256'), 'hex')
    for update;
  if inv.id is null or inv.revoked_at is not null or inv.accepted_at is not null or inv.expires_at <= now() then
    raise exception 'invite not valid' using errcode = '22023';
  end if;
  select lower(u.email) into my_email from auth.users u where u.id = me;
  if my_email is distinct from inv.email then
    raise exception 'invite is for another email' using errcode = '42501';
  end if;
  if exists (select 1 from public.household_members m where m.household_id = inv.household_id and m.user_id = me) then
    raise exception 'already in this family' using errcode = '22023';
  end if;
  insert into public.household_caregivers (household_id, user_id, invite_id, relationship, child_ids, permissions)
  values (inv.household_id, me, inv.id, inv.relationship, inv.child_ids, inv.permissions)
  on conflict (household_id, user_id) do update
    set invite_id = excluded.invite_id, relationship = excluded.relationship, child_ids = excluded.child_ids,
        permissions = excluded.permissions, revoked_at = null, created_at = now();
  update public.household_invites set accepted_at = now(), accepted_by = me where id = inv.id;
  perform public.log_audit('household.invite_accepted', 'household', inv.household_id::text, jsonb_build_object('invite', inv.id));
  return inv.household_id;
end;
$$;
revoke execute on function public.accept_household_invite(text) from public, anon;
grant execute on function public.accept_household_invite(text) to authenticated;

-- A household adult removes a caregiver, or a caregiver leaves.
create or replace function public.remove_caregiver(p_caregiver uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  hh uuid;
begin
  update public.household_caregivers c set revoked_at = now()
    where c.id = p_caregiver and c.revoked_at is null
      and (public.is_household_member(c.household_id) or c.user_id = (select auth.uid()))
    returning c.household_id into hh;
  if hh is not null then
    perform public.log_audit('household.caregiver_removed', 'household', hh::text, jsonb_build_object('caregiver', p_caregiver));
  end if;
end;
$$;
revoke execute on function public.remove_caregiver(uuid) from public, anon;
grant execute on function public.remove_caregiver(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- What a caregiver sees
-- ---------------------------------------------------------------------------
create or replace function public.caregiver_children()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'caregiver_id', c.id,
      'child_id', ch.id,
      'nickname', ch.nickname,
      'avatar', ch.avatar,
      'family', h.name,
      'permissions', to_jsonb(c.permissions),
      'waiting', case when 'approve_challenges' = any (c.permissions)
        then (select count(*) from public.achievement_submissions s where s.child_id = ch.id and s.status = 'ready_for_review') else 0 end
    ) order by h.name, ch.created_at), '[]'::jsonb)
  from public.household_caregivers c
  join public.households h on h.id = c.household_id
  join public.child_profiles ch on ch.household_id = c.household_id and ch.id = any (c.child_ids)
  where c.user_id = (select auth.uid()) and c.revoked_at is null;
$$;
revoke execute on function public.caregiver_children() from public, anon;
grant execute on function public.caregiver_children() to authenticated;

create or replace function public.caregiver_child_view(p_child uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  c public.household_caregivers;
  ch public.child_profiles;
  out jsonb;
  plan uuid;
begin
  select * into ch from public.child_profiles where id = p_child;
  select * into c from public.household_caregivers g
    where g.user_id = (select auth.uid()) and g.revoked_at is null and g.household_id = ch.household_id and p_child = any (g.child_ids);
  if c.id is null then
    return null;
  end if;
  out := jsonb_build_object('child_id', ch.id, 'nickname', ch.nickname, 'avatar', ch.avatar,
    'division', (select d.name from public.divisions d where d.id = ch.division_id),
    'permissions', to_jsonb(c.permissions));
  if 'see_progress' = any (c.permissions) then
    out := out || jsonb_build_object(
      'lessons_done', (select count(*) from public.lesson_progress p where p.child_id = ch.id and p.status = 'completed'),
      'badges', (select count(*) from public.badge_awards b where b.child_id = ch.id),
      'challenges_done', (select count(*) from public.achievement_submissions s where s.child_id = ch.id and s.status = 'approved'));
    out := out || jsonb_build_object('recent', coalesce((
      select jsonb_agg(r) from (
        select r from (
          select jsonb_build_object('kind', 'lesson', 'title', l.title, 'on', p.completed_at) r, p.completed_at at_
            from public.lesson_progress p join public.lessons l on l.id = p.lesson_id
            where p.child_id = ch.id and p.status = 'completed'
          union all
          select jsonb_build_object('kind', 'badge', 'title', b.name, 'on', a.awarded_at), a.awarded_at
            from public.badge_awards a join public.badges b on b.id = a.badge_id where a.child_id = ch.id
        ) y order by at_ desc nulls last limit 8) z), '[]'::jsonb));
  end if;
  if 'see_plan' = any (c.permissions) then
    select p.id into plan from public.learning_plans p where p.child_id = ch.id and p.status = 'approved';
    out := out || jsonb_build_object('plan', coalesce((
      select jsonb_agg(jsonb_build_object('kind', i.kind, 'title', i.title, 'horizon', i.horizon, 'done', i.status = 'done') order by i.horizon, i.sort_order)
      from public.learning_plan_items i where i.plan_id = plan and i.status <> 'removed' and i.horizon <= 30), '[]'::jsonb));
  end if;
  if 'approve_challenges' = any (c.permissions) then
    out := out || jsonb_build_object('waiting', coalesce((
      select jsonb_agg(jsonb_build_object('id', s.id, 'title', a.title, 'reflection', s.child_reflection, 'since', s.updated_at) order by s.updated_at)
      from public.achievement_submissions s join public.achievements a on a.id = s.achievement_id
      where s.child_id = ch.id and s.status = 'ready_for_review'), '[]'::jsonb));
  end if;
  return out;
end;
$$;
revoke execute on function public.caregiver_child_view(uuid) from public, anon;
grant execute on function public.caregiver_child_view(uuid) to authenticated;

-- A caregiver with "approve challenges" reviews a submitted challenge.
create or replace function public.caregiver_review_submission(p_submission uuid, p_decision text, p_feedback text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  s public.achievement_submissions;
begin
  if p_decision not in ('approved', 'more_practice') then
    raise exception 'bad decision' using errcode = '22023';
  end if;
  select * into s from public.achievement_submissions where id = p_submission;
  if s.id is null or not public.caregiver_can(s.child_id, 'approve_challenges') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  update public.achievement_submissions
    set status = p_decision::public.submission_status,
        reviewed_by = (select auth.uid()),
        parent_feedback = nullif(left(trim(coalesce(p_feedback, '')), 500), ''),
        completed_on = case when p_decision = 'approved' then current_date else null end
    where id = s.id and status = 'ready_for_review';
  return found;
end;
$$;
revoke execute on function public.caregiver_review_submission(uuid, text, text) from public, anon;
grant execute on function public.caregiver_review_submission(uuid, text, text) to authenticated;

-- Reviews may now come from a household adult or a caregiver allowed to approve.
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
    if new.reviewed_by is null or not (
      exists (select 1 from public.household_members m where m.household_id = new.household_id and m.user_id = new.reviewed_by)
      or exists (select 1 from public.household_caregivers g
                 where g.household_id = new.household_id and g.user_id = new.reviewed_by and g.revoked_at is null
                   and new.child_id = any (g.child_ids) and 'approve_challenges' = any (g.permissions))
    ) then
      raise exception 'only an adult in the household can review an achievement';
    end if;
  end if;
  return new;
end;
$$;

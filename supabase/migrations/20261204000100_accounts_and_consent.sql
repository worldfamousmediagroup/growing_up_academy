-- The Growing Up Academy: accounts, households, consent and staff roles.
--
-- Children never receive their own login. Every row that holds family data
-- carries a household_id, and row-level security on that column keeps one
-- family's data invisible to every other family.

create extension if not exists pgcrypto;

-- Shared trigger to keep updated_at current.
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Staff (academy employees). Separate from parents on purpose.
-- ---------------------------------------------------------------------------
create type public.staff_role as enum ('owner', 'content_editor', 'content_reviewer', 'support');

create table public.staff_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.staff_role not null,
  granted_at timestamptz not null default now(),
  granted_by uuid references auth.users (id) on delete set null,
  primary key (user_id, role)
);

-- ---------------------------------------------------------------------------
-- Adults and households
-- ---------------------------------------------------------------------------
create table public.adult_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger adult_profiles_touch before update on public.adult_profiles
  for each row execute function public.touch_updated_at();

create table public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'My family' check (char_length(name) between 1 and 80),
  created_by uuid not null references auth.users (id) on delete cascade,
  stripe_customer_id text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger households_touch before update on public.households
  for each row execute function public.touch_updated_at();

create type public.household_role as enum ('owner', 'guardian');

create table public.household_members (
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.household_role not null default 'guardian',
  created_at timestamptz not null default now(),
  primary key (household_id, user_id)
);
create index household_members_user_idx on public.household_members (user_id);

-- ---------------------------------------------------------------------------
-- Verifiable parental consent
-- ---------------------------------------------------------------------------
create type public.consent_method as enum (
  'email_plus',          -- development and test only
  'card_verification',   -- planned launch method, pending legal review
  'government_id',
  'video_call',
  'signed_form'
);

create table public.consent_records (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  given_by uuid not null references auth.users (id) on delete cascade,
  notice_version text not null,
  method public.consent_method not null,
  signer_name text not null check (char_length(signer_name) between 2 and 120),
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index consent_records_household_idx on public.consent_records (household_id);

-- ---------------------------------------------------------------------------
-- Age divisions (configurable, not hardcoded)
-- ---------------------------------------------------------------------------
create table public.divisions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  tagline text not null default '',
  min_age int not null check (min_age between 3 and 21),
  max_age int not null check (max_age between 3 and 21),
  theme text not null default 'junior',
  sort_order int not null default 0,
  is_launched boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (min_age <= max_age)
);
create trigger divisions_touch before update on public.divisions
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Child profiles: the minimum we need, nothing more.
-- ---------------------------------------------------------------------------
create table public.child_profiles (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  nickname text not null check (nickname ~ '^[A-Za-z][A-Za-z0-9 ]{1,19}$'),
  birth_year int not null check (birth_year between 2000 and 2100),
  division_id uuid not null references public.divisions (id),
  avatar jsonb not null default '{}'::jsonb,
  interests text[] not null default '{}',
  picture_pin_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index child_profiles_household_idx on public.child_profiles (household_id);
create trigger child_profiles_touch before update on public.child_profiles
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Helper functions used by row-level security. security definer so that the
-- policies below do not recurse into each other.
-- ---------------------------------------------------------------------------
create or replace function public.is_household_member(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.household_members m
    where m.household_id = target and m.user_id = (select auth.uid())
  );
$$;

create or replace function public.is_household_owner(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.household_members m
    where m.household_id = target and m.user_id = (select auth.uid()) and m.role = 'owner'
  );
$$;

create or replace function public.has_active_consent(target uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.consent_records c
    where c.household_id = target and c.revoked_at is null
  );
$$;

create or replace function public.has_staff_role(wanted public.staff_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.staff_roles s
    where s.user_id = (select auth.uid()) and (s.role = any (wanted) or s.role = 'owner')
  );
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.staff_roles s where s.user_id = (select auth.uid()));
$$;

-- ---------------------------------------------------------------------------
-- Registration: every new adult gets a profile and a household they own.
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_household uuid;
  name text;
begin
  name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), 'Parent');
  insert into public.adult_profiles (user_id, display_name) values (new.id, left(name, 80));
  insert into public.households (created_by, name)
    values (new.id, left(name || '''s family', 80))
    returning id into new_household;
  insert into public.household_members (household_id, user_id, role)
    values (new_household, new.id, 'owner');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table public.staff_roles enable row level security;
alter table public.adult_profiles enable row level security;
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.consent_records enable row level security;
alter table public.divisions enable row level security;
alter table public.child_profiles enable row level security;

-- Staff roles: you can see your own; only owners manage them.
create policy staff_roles_read_own on public.staff_roles
  for select to authenticated using (user_id = (select auth.uid()) or public.has_staff_role('{owner}'));
create policy staff_roles_owner_write on public.staff_roles
  for all to authenticated using (public.has_staff_role('{owner}')) with check (public.has_staff_role('{owner}'));

-- Adult profiles: yourself, people in your household, and support staff.
create policy adult_profiles_select on public.adult_profiles
  for select to authenticated using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.household_members mine
      join public.household_members theirs on theirs.household_id = mine.household_id
      where mine.user_id = (select auth.uid()) and theirs.user_id = adult_profiles.user_id
    )
    or public.has_staff_role('{support}')
  );
create policy adult_profiles_update_own on public.adult_profiles
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Households
create policy households_select on public.households
  for select to authenticated using (public.is_household_member(id) or public.has_staff_role('{support}'));
create policy households_update_owner on public.households
  for update to authenticated using (public.is_household_owner(id)) with check (public.is_household_owner(id));

-- Household members: visible inside the household; changed only by its owner.
create policy household_members_select on public.household_members
  for select to authenticated using (public.is_household_member(household_id) or public.has_staff_role('{support}'));
create policy household_members_owner_write on public.household_members
  for all to authenticated using (public.is_household_owner(household_id)) with check (public.is_household_owner(household_id));

-- Consent: adults in the household read; an adult records consent for their own household.
-- Consent is never edited, only revoked (a column update by the household owner).
create policy consent_select on public.consent_records
  for select to authenticated using (public.is_household_member(household_id) or public.has_staff_role('{support}'));
create policy consent_insert on public.consent_records
  for insert to authenticated with check (
    public.is_household_member(household_id) and given_by = (select auth.uid()) and revoked_at is null
  );
create policy consent_revoke on public.consent_records
  for update to authenticated using (public.is_household_owner(household_id)) with check (public.is_household_owner(household_id));
revoke update on public.consent_records from authenticated;
grant update (revoked_at) on public.consent_records to authenticated;

-- Divisions: public catalog; staff edit.
create policy divisions_public_read on public.divisions for select to anon, authenticated using (true);
create policy divisions_staff_write on public.divisions
  for all to authenticated using (public.has_staff_role('{content_editor}')) with check (public.has_staff_role('{content_editor}'));

-- Child profiles: only adults in the household. A child profile can be created
-- only after the household has active verifiable parental consent.
create policy child_profiles_select on public.child_profiles
  for select to authenticated using (public.is_household_member(household_id) or public.has_staff_role('{support}'));
create policy child_profiles_insert on public.child_profiles
  for insert to authenticated with check (
    public.is_household_member(household_id) and public.has_active_consent(household_id)
  );
create policy child_profiles_update on public.child_profiles
  for update to authenticated using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));
create policy child_profiles_delete on public.child_profiles
  for delete to authenticated using (public.is_household_member(household_id));

-- Plans, prices and entitlements are rows (editable in the admin center and
-- mirrored to Stripe). Card data never touches this database.

create table public.plans (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  description text not null default '',
  features text[] not null default '{}',
  max_children int not null default 1 check (max_children between 0 and 50),
  is_free boolean not null default false,
  is_active boolean not null default true,      -- shown and purchasable
  is_public boolean not null default true,      -- listed on the pricing page
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger plans_touch before update on public.plans
  for each row execute function public.touch_updated_at();

create table public.plan_prices (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans (id) on delete cascade,
  interval text not null check (interval in ('month', 'year', 'once')),
  amount_cents int not null check (amount_cents >= 0),
  currency text not null default 'usd',
  stripe_price_id text unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- What a plan unlocks, e.g. 'premium_programs', 'narration', 'certificates'.
create table public.plan_entitlements (
  plan_id uuid not null references public.plans (id) on delete cascade,
  entitlement text not null check (entitlement ~ '^[a-z0-9_]+$'),
  primary key (plan_id, entitlement)
);

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  plan_id uuid not null references public.plans (id),
  stripe_subscription_id text unique,
  status text not null check (status in ('trialing', 'active', 'past_due', 'canceled', 'incomplete', 'incomplete_expired', 'unpaid', 'paused')),
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index subscriptions_household_idx on public.subscriptions (household_id);
create trigger subscriptions_touch before update on public.subscriptions
  for each row execute function public.touch_updated_at();

-- Processed Stripe webhook events, so each one is applied exactly once.
create table public.stripe_events (
  id text primary key,
  type text not null,
  received_at timestamptz not null default now()
);

-- The plan in force for a household: its active paid subscription, else the free plan.
create or replace function public.household_plan(target uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select s.plan_id from public.subscriptions s
       where s.household_id = target and s.status in ('active', 'trialing', 'past_due')
       order by s.created_at desc limit 1),
    (select p.id from public.plans p where p.is_free order by p.sort_order limit 1)
  );
$$;

create or replace function public.household_has_entitlement(target uuid, wanted text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.plan_entitlements e
    where e.plan_id = public.household_plan(target) and e.entitlement = wanted
  );
$$;

-- The number of child profiles is limited by the plan. Enforced in the database.
create or replace function public.check_child_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  limit_count int;
  current_count int;
begin
  select p.max_children into limit_count from public.plans p where p.id = public.household_plan(new.household_id);
  select count(*) into current_count from public.child_profiles c where c.household_id = new.household_id;
  if current_count >= coalesce(limit_count, 1) then
    raise exception 'child profile limit reached for this plan' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger child_profiles_limit before insert on public.child_profiles
  for each row execute function public.check_child_limit();

-- ---------------------------------------------------------------------------
-- Books and permanent QR codes
-- ---------------------------------------------------------------------------
create table public.qr_links (
  code text primary key check (code ~ '^[a-z0-9-]{2,40}$'),
  destination text not null check (destination ~ '^/[A-Za-z0-9/_\-?=&.#]*$'),
  label text not null default '',
  storybook_id uuid references public.storybooks (id) on delete set null,
  is_active boolean not null default true,
  scan_count bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger qr_links_touch before update on public.qr_links
  for each row execute function public.touch_updated_at();

-- Anonymous, count-only scan tracking (no personal data).
create or replace function public.resolve_qr(scan_code text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  target text;
begin
  update public.qr_links set scan_count = scan_count + 1
    where code = scan_code and is_active
    returning destination into target;
  return target;
end;
$$;
grant execute on function public.resolve_qr(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Institutions: tables exist now, kept behind the 'institutions' feature flag.
-- ---------------------------------------------------------------------------
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null default 'school',
  created_at timestamptz not null default now()
);
create table public.org_members (
  organization_id uuid not null references public.organizations (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('org_admin', 'teacher')),
  primary key (organization_id, user_id)
);
create table public.classrooms (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Operations
-- ---------------------------------------------------------------------------
create table public.feature_flags (
  key text primary key check (key ~ '^[a-z0-9_]+$'),
  description text not null default '',
  enabled boolean not null default false,
  updated_at timestamptz not null default now()
);
create trigger feature_flags_touch before update on public.feature_flags
  for each row execute function public.touch_updated_at();

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor uuid references auth.users (id) on delete set null,
  action text not null,
  target_type text,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_created_idx on public.audit_log (created_at desc);

-- The only way to write the audit log. Rows are never updated or deleted.
create or replace function public.log_audit(p_action text, p_target_type text, p_target_id text, p_details jsonb default '{}'::jsonb)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.audit_log (actor, action, target_type, target_id, details)
  values ((select auth.uid()), p_action, p_target_type, p_target_id, coalesce(p_details, '{}'::jsonb));
$$;
revoke execute on function public.log_audit(text, text, text, jsonb) from public, anon;
grant execute on function public.log_audit(text, text, text, jsonb) to authenticated;

create table public.notification_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  approval_emails boolean not null default true,
  weekly_report boolean not null default true,
  product_news boolean not null default false,
  updated_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null,
  title text not null,
  body text not null default '',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  topic text not null default 'general',
  message text not null check (char_length(message) between 5 and 4000),
  status text not null default 'open' check (status in ('open', 'answered', 'closed')),
  created_at timestamptz not null default now()
);

create table public.data_requests (
  id uuid primary key default gen_random_uuid(),
  household_id uuid references public.households (id) on delete set null,
  requested_by uuid references auth.users (id) on delete set null,
  kind text not null check (kind in ('export', 'delete_child', 'delete_account')),
  status text not null default 'completed' check (status in ('pending', 'completed')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table public.plans enable row level security;
alter table public.plan_prices enable row level security;
alter table public.plan_entitlements enable row level security;
alter table public.subscriptions enable row level security;
alter table public.stripe_events enable row level security;
alter table public.qr_links enable row level security;
alter table public.organizations enable row level security;
alter table public.org_members enable row level security;
alter table public.classrooms enable row level security;
alter table public.feature_flags enable row level security;
alter table public.audit_log enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.notifications enable row level security;
alter table public.support_tickets enable row level security;
alter table public.data_requests enable row level security;

create policy plans_read on public.plans for select to anon, authenticated using (is_active or public.is_staff());
create policy plans_write on public.plans for all to authenticated
  using (public.has_staff_role('{owner}')) with check (public.has_staff_role('{owner}'));
create policy plan_prices_read on public.plan_prices for select to anon, authenticated using (is_active or public.is_staff());
create policy plan_prices_write on public.plan_prices for all to authenticated
  using (public.has_staff_role('{owner}')) with check (public.has_staff_role('{owner}'));
create policy plan_entitlements_read on public.plan_entitlements for select to anon, authenticated using (true);
create policy plan_entitlements_write on public.plan_entitlements for all to authenticated
  using (public.has_staff_role('{owner}')) with check (public.has_staff_role('{owner}'));

-- Subscriptions are written only by the server (Stripe webhooks, service role).
create policy subscriptions_select on public.subscriptions for select to authenticated
  using (public.is_household_member(household_id) or public.has_staff_role('{support}'));
-- stripe_events: no policies, so only the service role can touch it.

create policy qr_read_staff on public.qr_links for select to authenticated using (public.is_staff());
create policy qr_write on public.qr_links for all to authenticated
  using (public.has_staff_role('{content_editor}')) with check (public.has_staff_role('{content_editor}'));

create policy orgs_staff on public.organizations for all to authenticated
  using (public.has_staff_role('{owner}')) with check (public.has_staff_role('{owner}'));
create policy org_members_staff on public.org_members for all to authenticated
  using (public.has_staff_role('{owner}')) with check (public.has_staff_role('{owner}'));
create policy classrooms_staff on public.classrooms for all to authenticated
  using (public.has_staff_role('{owner}')) with check (public.has_staff_role('{owner}'));

create policy flags_read on public.feature_flags for select to anon, authenticated using (true);
create policy flags_write on public.feature_flags for all to authenticated
  using (public.has_staff_role('{owner}')) with check (public.has_staff_role('{owner}'));

create policy audit_read on public.audit_log for select to authenticated using (public.has_staff_role('{owner}'));

create policy notif_prefs_own on public.notification_preferences for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy notifications_own on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy notifications_mark_read on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Anyone may contact us; only support staff read tickets.
create policy tickets_insert on public.support_tickets for insert to anon, authenticated
  with check (status = 'open' and (user_id is null or user_id = (select auth.uid())));
create policy tickets_read on public.support_tickets for select to authenticated using (public.has_staff_role('{support}'));
create policy tickets_update on public.support_tickets for update to authenticated
  using (public.has_staff_role('{support}')) with check (public.has_staff_role('{support}'));

create policy data_requests_select on public.data_requests for select to authenticated
  using (requested_by = (select auth.uid()) or public.has_staff_role('{support}'));
create policy data_requests_insert on public.data_requests for insert to authenticated
  with check (requested_by = (select auth.uid()));

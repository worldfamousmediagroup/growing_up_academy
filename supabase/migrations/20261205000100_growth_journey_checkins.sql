-- My Growth Journey, Phase Three: monthly check-ins.
--
-- About once a month a parent answers a short check-in for each child: how
-- each goal is going, whether activities feel too easy or too hard, a win to
-- celebrate and the goals for the next month. Nothing is a score. A check-in
-- never changes the plan by itself: the parent sees a new draft plan with its
-- reasons and approves it first.

create table public.parent_checkins (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  child_id uuid not null,
  plan_id uuid references public.learning_plans (id) on delete set null,
  created_by uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  old_goals text[] not null default '{}' check (cardinality(old_goals) <= 10),
  new_goals text[] not null default '{}' check (cardinality(new_goals) <= 10),
  goal_progress jsonb not null default '{}'::jsonb check (jsonb_typeof(goal_progress) = 'object' and pg_column_size(goal_progress) <= 2000),
  pace text not null default 'about_right' check (pace in ('too_easy', 'about_right', 'too_hard')),
  wins text check (char_length(wins) <= 500),
  notes text check (char_length(notes) <= 500),
  plan_updated_at timestamptz,
  foreign key (child_id, household_id) references public.child_profiles (id, household_id) on delete cascade
);
create index parent_checkins_child_idx on public.parent_checkins (child_id, created_at desc);
create index parent_checkins_household_idx on public.parent_checkins (household_id);

alter table public.parent_checkins enable row level security;

-- Household adults only. Helpers, children's devices and other families never see check-ins.
create policy parent_checkins_household on public.parent_checkins for all to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

grant select, insert, update on public.parent_checkins to authenticated;

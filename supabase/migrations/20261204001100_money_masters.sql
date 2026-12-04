-- Money Masters (sample build).
--
-- 1. Levels and badges are counted per achievement program, so Money Masters
--    challenges never count toward the Charm School levels or graduation.
-- 2. Premium checks on starting a challenge and saving a quiz result, so a
--    child can only use a premium program the family has.
-- 3. The Money Lab simulator's saved state. Pretend coins only: nothing here
--    is real money, and nothing is ever bought or paid.

-- ---------------------------------------------------------------------------
-- Per-program awards
-- ---------------------------------------------------------------------------
create or replace function public.award_on_approval()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  the_badge uuid;
  the_program uuid;
  needed int;
  approved_in_badge int;
  approved_in_program int;
  badges_in_program int;
  lvl record;
begin
  if new.status <> 'approved' or (tg_op = 'UPDATE' and old.status = 'approved') then
    return new;
  end if;

  select a.badge_id, b.required_count, b.achievement_program_id into the_badge, needed, the_program
    from public.achievements a join public.badges b on b.id = a.badge_id
    where a.id = new.achievement_id;

  select count(*) into approved_in_badge
    from public.achievement_submissions s join public.achievements a on a.id = s.achievement_id
    where s.child_id = new.child_id and s.status in ('approved', 'completed') and a.badge_id = the_badge;

  if approved_in_badge >= needed then
    insert into public.badge_awards (child_id, badge_id, household_id)
    values (new.child_id, the_badge, new.household_id)
    on conflict do nothing;
  end if;

  select count(*) into approved_in_program
    from public.achievement_submissions s
    join public.achievements a on a.id = s.achievement_id
    join public.badges b on b.id = a.badge_id
    where s.child_id = new.child_id and s.status in ('approved', 'completed') and b.achievement_program_id = the_program;
  select count(*) into badges_in_program
    from public.badge_awards w join public.badges b on b.id = w.badge_id
    where w.child_id = new.child_id and b.achievement_program_id = the_program;

  for lvl in
    select l.id, l.required_verified, l.requires_all_badges from public.levels l where l.achievement_program_id = the_program
  loop
    if approved_in_program >= lvl.required_verified and (
      not lvl.requires_all_badges
      or badges_in_program >= (select count(*) from public.badges b where b.achievement_program_id = the_program)
    ) then
      insert into public.level_awards (child_id, level_id, household_id)
      values (new.child_id, lvl.id, new.household_id)
      on conflict do nothing;
    end if;
  end loop;
  return new;
end;
$$;

-- Charm School graduation counts only the Charm School handbook.
create or replace function public.child_graduation(token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with handbook as (select id from public.achievement_programs where slug = 'charm-school-handbook')
  select jsonb_build_object(
    'graduated', exists (
      select 1 from public.level_awards w join public.levels l on l.id = w.level_id
      where w.child_id = c.id and l.slug = 'gold' and l.achievement_program_id = (select id from handbook)),
    'approved', (
      select count(*) from public.achievement_submissions s
      join public.achievements a on a.id = s.achievement_id
      join public.badges b on b.id = a.badge_id
      where s.child_id = c.id and s.status in ('approved', 'completed') and b.achievement_program_id = (select id from handbook)),
    'needed', coalesce((select required_verified from public.levels where slug = 'gold' and achievement_program_id = (select id from handbook)), 100),
    'badges', (
      select count(*) from public.badge_awards w join public.badges b on b.id = w.badge_id
      where w.child_id = c.id and b.achievement_program_id = (select id from handbook)),
    'badges_total', (
      select count(*) from public.badges b
      where public.is_live(b.status, b.publish_at) and b.achievement_program_id = (select id from handbook)),
    'levels', coalesce((
      select jsonb_agg(l.slug order by l.sort_order) from public.level_awards w join public.levels l on l.id = w.level_id
      where w.child_id = c.id and l.achievement_program_id = (select id from handbook)), '[]'::jsonb)
  )
  from public.child_session_child(token) c
  where c.id is not null;
$$;

-- ---------------------------------------------------------------------------
-- Premium checks for challenges and quiz results
-- ---------------------------------------------------------------------------
-- True when the program exists, is premium, and the household does not have it.
create or replace function public.program_blocked_for(program uuid, household uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select p.requires_premium from public.programs p where p.id = program), false)
     and not public.household_has_entitlement(household, 'premium_programs');
$$;
revoke all on function public.program_blocked_for(uuid, uuid) from public, anon, authenticated;

create or replace function public.child_start_achievement(token text, achievement uuid)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c public.child_profiles;
  the_program uuid;
begin
  c := public.child_session_child(token);
  if c.id is null then return false; end if;
  select ap.program_id into the_program
    from public.achievements a
    join public.badges b on b.id = a.badge_id
    join public.achievement_programs ap on ap.id = b.achievement_program_id
    where a.id = achievement and public.is_live(a.status, a.publish_at) and public.is_live(b.status, b.publish_at);
  if not found then return false; end if;
  if public.program_blocked_for(the_program, c.household_id) then return false; end if;
  insert into public.achievement_submissions (child_id, household_id, achievement_id, status)
  values (c.id, c.household_id, achievement, 'in_progress')
  on conflict (child_id, achievement_id) do nothing;
  return true;
end;
$$;

create or replace function public.child_record_activity(token text, activity uuid, solved boolean)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c public.child_profiles;
  the_program uuid;
begin
  c := public.child_session_child(token);
  if c.id is null then return false; end if;
  select coalesce(co.program_id, sb.program_id) into the_program
    from public.activities a
    left join public.lessons l on l.id = a.lesson_id
    left join public.courses co on co.id = l.course_id
    left join public.storybooks sb on sb.id = a.storybook_id
    where a.id = activity and public.is_live(a.status, a.publish_at);
  if not found then return false; end if;
  if public.program_blocked_for(the_program, c.household_id) then return false; end if;
  insert into public.activity_results (child_id, activity_id, household_id, attempts, solved, first_try)
  values (c.id, activity, c.household_id, 1, solved, solved)
  on conflict (child_id, activity_id) do update
    set attempts = public.activity_results.attempts + 1,
        solved = public.activity_results.solved or excluded.solved,
        updated_at = now();
  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- Money Lab simulator (pretend coins)
-- ---------------------------------------------------------------------------
create table public.money_sim (
  child_id uuid primary key references public.child_profiles (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  day int not null default 1 check (day between 1 and 100000),
  unsorted int not null default 0 check (unsorted between 0 and 9999),
  spend int not null default 0 check (spend between 0 and 9999),
  save int not null default 0 check (save between 0 and 9999),
  share int not null default 0 check (share between 0 and 9999),
  earned int not null default 0 check (earned between 0 and 1000000),
  given int not null default 0 check (given between 0 and 1000000),
  goal text check (goal ~ '^[a-z0-9-]{1,30}$'),
  owned text[] not null default '{}' check (cardinality(owned) <= 100),
  done_today text[] not null default '{}' check (cardinality(done_today) <= 20),
  updated_at timestamptz not null default now()
);
alter table public.money_sim enable row level security;
-- Grown-ups can see their own children's pretend jars. Children write only
-- through child_money_save below.
create policy money_sim_select on public.money_sim for select to authenticated
  using (public.is_household_member(household_id));
revoke insert, update, delete on public.money_sim from anon, authenticated;

create or replace function public.child_money_state(token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'day', m.day, 'unsorted', m.unsorted, 'spend', m.spend, 'save', m.save, 'share', m.share,
    'earned', m.earned, 'given', m.given, 'goal', m.goal, 'owned', to_jsonb(m.owned), 'doneToday', to_jsonb(m.done_today))
  from public.child_session_child(token) c
  join public.money_sim m on m.child_id = c.id;
$$;

-- Saves the simulator. Anything out of shape or out of bounds is refused.
create or replace function public.child_money_save(token text, state jsonb)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c public.child_profiles;
  the_program uuid;
  owned text[];
  done text[];
begin
  c := public.child_session_child(token);
  if c.id is null or jsonb_typeof(state) <> 'object' then return false; end if;
  select p.id into the_program from public.programs p
    where p.slug = 'money-masters' and p.release_state = 'available' and public.is_live(p.status, p.publish_at);
  if not found or public.program_blocked_for(the_program, c.household_id) then return false; end if;
  if jsonb_typeof(state -> 'owned') <> 'array' or jsonb_typeof(state -> 'doneToday') <> 'array' then return false; end if;
  select coalesce(array_agg(x), '{}') into owned from jsonb_array_elements_text(state -> 'owned') x;
  select coalesce(array_agg(x), '{}') into done from jsonb_array_elements_text(state -> 'doneToday') x;
  if exists (select 1 from unnest(owned || done) x where x !~ '^[a-z0-9-]{1,30}$') then return false; end if;

  insert into public.money_sim as m (child_id, household_id, day, unsorted, spend, save, share, earned, given, goal, owned, done_today, updated_at)
  values (
    c.id, c.household_id,
    (state ->> 'day')::int, (state ->> 'unsorted')::int, (state ->> 'spend')::int, (state ->> 'save')::int,
    (state ->> 'share')::int, (state ->> 'earned')::int, (state ->> 'given')::int,
    nullif(state ->> 'goal', ''), owned, done, now())
  on conflict (child_id) do update set
    day = excluded.day, unsorted = excluded.unsorted, spend = excluded.spend, save = excluded.save,
    share = excluded.share, earned = excluded.earned, given = excluded.given, goal = excluded.goal,
    owned = excluded.owned, done_today = excluded.done_today, updated_at = now();
  return true;
exception
  when invalid_text_representation or numeric_value_out_of_range or check_violation or not_null_violation then
    return false;
end;
$$;

do $$
declare fn text;
begin
  foreach fn in array array['child_money_state(text)', 'child_money_save(text,jsonb)', 'child_graduation(text)',
                            'child_start_achievement(text,uuid)', 'child_record_activity(text,uuid,boolean)'] loop
    execute format('revoke all on function public.%s from public', fn);
    execute format('grant execute on function public.%s to anon, authenticated', fn);
  end loop;
end $$;

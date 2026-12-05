-- Academy World Phase Two: the mission engine's database side, the first
-- mission ("A Seat at the Table") and each child's world settings.
--
-- Trust rules (docs/world/EDUCATIONAL_MISSION_ENGINE.md):
-- - The child's device sends step answers, never "give me the stamp".
-- - world_check_step checks every answer against the stored mission version.
-- - Steps must come in order; a finished step is a checkpoint, so a refresh or
--   lost Wi-Fi resumes at the last step. Repeats never count twice.
-- - Parents read progress; nobody writes it except through these functions.

create table public.world_missions (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{1,40}$'),
  title text not null,
  program_slug text not null,
  scene text not null,
  is_premium boolean not null default false,
  current_version int not null default 1,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger world_missions_touch before update on public.world_missions
  for each row execute function public.touch_updated_at();

-- Every version a child may have started is kept, never edited.
create table public.world_mission_versions (
  mission_id uuid not null references public.world_missions (id) on delete cascade,
  version int not null check (version > 0),
  definition jsonb not null check (jsonb_typeof(definition -> 'steps') = 'array'),
  created_at timestamptz not null default now(),
  primary key (mission_id, version)
);

create table public.world_mission_progress (
  child_id uuid not null references public.child_profiles (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  mission_id uuid not null references public.world_missions (id) on delete cascade,
  version int not null,
  -- The next step to play (0 = start). Reset to 0 when the mission is finished.
  next_step int not null default 0 check (next_step >= 0),
  -- The child's pick on the reflect step (a choice id, never free text).
  reflection text check (reflection ~ '^[a-z0-9-]{1,40}$'),
  times_completed int not null default 0,
  first_completed_at timestamptz,
  last_completed_at timestamptz,
  started_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (child_id, mission_id)
);
create index world_mission_progress_household_idx on public.world_mission_progress (household_id);
create trigger world_mission_progress_household before insert or update on public.world_mission_progress
  for each row execute function public.check_progress_household();

-- A grown-up's choice for each child: may this child use the 3D world? No row
-- means the default: yes. With 3D off, missions still play as Classic picture cards.
create table public.world_preferences (
  child_id uuid primary key references public.child_profiles (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  enabled boolean not null default true,
  updated_by uuid references auth.users (id) on delete set null default auth.uid(),
  updated_at timestamptz not null default now()
);
create index world_preferences_household_idx on public.world_preferences (household_id);
create trigger world_preferences_touch before update on public.world_preferences
  for each row execute function public.touch_updated_at();
create trigger world_preferences_household before insert or update on public.world_preferences
  for each row execute function public.check_progress_household();

alter table public.world_missions enable row level security;
alter table public.world_mission_versions enable row level security;
alter table public.world_mission_progress enable row level security;
alter table public.world_preferences enable row level security;

create policy world_missions_read on public.world_missions for select to anon, authenticated
  using (status = 'published' or public.is_staff());
create policy world_mission_versions_read on public.world_mission_versions for select to anon, authenticated
  using (exists (select 1 from public.world_missions m where m.id = mission_id and (m.status = 'published' or public.is_staff())));
create policy world_mission_progress_read on public.world_mission_progress for select to authenticated
  using (public.is_household_member(household_id));
create policy world_preferences_household on public.world_preferences for all to authenticated
  using (public.is_household_member(household_id)) with check (public.is_household_member(household_id));

-- ---------------------------------------------------------------------------
-- Is this answer right for this step? Same rules as checkStep in
-- src/world/missions/schema.ts.
-- ---------------------------------------------------------------------------
create or replace function public.world_check_step(step jsonb, answer jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case step ->> 'type'
    when 'talk' then true
    when 'pause' then true
    when 'choose' then exists (
      select 1 from jsonb_array_elements(step -> 'choices') c
      where (c ->> 'best')::boolean and c ->> 'id' = answer ->> 'choice')
    when 'reflect' then exists (
      select 1 from jsonb_array_elements(step -> 'choices') c
      where c ->> 'id' = answer ->> 'choice')
    when 'place' then
      jsonb_typeof(answer -> 'placements') = 'object'
      and (select count(*) from jsonb_object_keys(answer -> 'placements')) = jsonb_array_length(step -> 'items')
      and not exists (
        select 1 from jsonb_array_elements(step -> 'items') i
        where (answer -> 'placements' ->> (i ->> 'id')) is distinct from i ->> 'slot')
    when 'sequence' then
      jsonb_typeof(answer -> 'order') = 'array'
      and jsonb_array_length(answer -> 'order') = jsonb_array_length(step -> 'items')
      and not exists (
        select 1 from jsonb_array_elements(step -> 'items') with ordinality i (item, n)
        where (answer -> 'order' ->> (n::int - 1)) is distinct from item ->> 'id')
    else false
  end;
$$;

-- The owner's switch for Academy World. Missions (in 3D or as Classic picture
-- cards) only run while it is on.
create or replace function public.world_flag_on()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select f.enabled from public.feature_flags f where f.key = 'academy_world'), false);
$$;
revoke all on function public.world_flag_on() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- What the child's device needs: are missions open, may this child use 3D,
-- and where each mission is.
-- ---------------------------------------------------------------------------
create or replace function public.child_world(token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  kid public.child_profiles;
begin
  select * into kid from public.child_session_child(token);
  if kid.id is null then
    return null;
  end if;
  return jsonb_build_object(
    'open', public.world_flag_on(),
    'three_d', public.world_flag_on() and coalesce((select p.enabled from public.world_preferences p where p.child_id = kid.id), true),
    'missions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'slug', m.slug,
        'version', m.current_version,
        -- A half-played older version starts again on the current one.
        'next_step', case when p.version = m.current_version then p.next_step else 0 end,
        'times_completed', coalesce(p.times_completed, 0),
        'locked', m.is_premium and not public.household_has_entitlement(kid.household_id, 'premium_programs')
      ) order by m.slug)
      from public.world_missions m
      left join public.world_mission_progress p on p.mission_id = m.id and p.child_id = kid.id
      where m.status = 'published'), '[]'::jsonb)
  );
end;
$$;
revoke all on function public.child_world(text) from public;
grant execute on function public.child_world(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- The child finished one step. Returns where the mission stands now.
-- ---------------------------------------------------------------------------
create or replace function public.child_mission_step(token text, mission text, step_id text, answer jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  kid public.child_profiles;
  m public.world_missions;
  steps jsonb;
  total int;
  idx int;
  step jsonb;
  prog public.world_mission_progress;
  next_index int;
  finished boolean := false;
  first_time boolean := false;
begin
  select * into kid from public.child_session_child(token);
  if kid.id is null then
    return jsonb_build_object('ok', false, 'reason', 'session');
  end if;
  if not public.world_flag_on() then
    return jsonb_build_object('ok', false, 'reason', 'closed');
  end if;
  select * into m from public.world_missions w where w.slug = mission and w.status = 'published';
  if m.id is null then
    return jsonb_build_object('ok', false, 'reason', 'mission');
  end if;
  if m.is_premium and not public.household_has_entitlement(kid.household_id, 'premium_programs') then
    return jsonb_build_object('ok', false, 'reason', 'premium');
  end if;
  select v.definition -> 'steps' into steps
    from public.world_mission_versions v where v.mission_id = m.id and v.version = m.current_version;
  total := jsonb_array_length(steps);
  select (n - 1)::int, s into idx, step
    from jsonb_array_elements(steps) with ordinality e (s, n) where s ->> 'id' = step_id;
  if idx is null then
    return jsonb_build_object('ok', false, 'reason', 'step');
  end if;

  select * into prog from public.world_mission_progress p where p.child_id = kid.id and p.mission_id = m.id for update;
  if prog.child_id is null then
    insert into public.world_mission_progress (child_id, household_id, mission_id, version)
    values (kid.id, kid.household_id, m.id, m.current_version)
    returning * into prog;
  elsif prog.version <> m.current_version then
    update public.world_mission_progress p set version = m.current_version, next_step = 0, updated_at = now()
      where p.child_id = kid.id and p.mission_id = m.id
      returning * into prog;
  end if;

  -- Already saved (a retry after lost Wi-Fi): nothing changes.
  if idx < prog.next_step then
    return jsonb_build_object('ok', true, 'correct', true, 'next_step', prog.next_step, 'finished', false);
  end if;
  -- Steps come in order.
  if idx > prog.next_step then
    return jsonb_build_object('ok', false, 'reason', 'order', 'next_step', prog.next_step);
  end if;
  if not public.world_check_step(step, coalesce(answer, '{}'::jsonb)) then
    return jsonb_build_object('ok', true, 'correct', false, 'next_step', prog.next_step, 'finished', false);
  end if;

  next_index := idx + 1;
  if next_index >= total then
    finished := true;
    first_time := prog.first_completed_at is null;
    next_index := 0;
  end if;
  update public.world_mission_progress p set
    next_step = next_index,
    reflection = case when step ->> 'type' = 'reflect' then answer ->> 'choice' else p.reflection end,
    times_completed = p.times_completed + case when finished then 1 else 0 end,
    first_completed_at = case when finished then coalesce(p.first_completed_at, now()) else p.first_completed_at end,
    last_completed_at = case when finished then now() else p.last_completed_at end,
    updated_at = now()
  where p.child_id = kid.id and p.mission_id = m.id;
  return jsonb_build_object('ok', true, 'correct', true, 'next_step', next_index, 'finished', finished, 'first_time', first_time);
end;
$$;
revoke all on function public.child_mission_step(text, text, text, jsonb) from public;
grant execute on function public.child_mission_step(text, text, text, jsonb) to anon, authenticated;

-- "Start again from the beginning" (keeps the finished count and stamp).
create or replace function public.child_mission_restart(token text, mission text)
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
  if kid.id is null then
    return false;
  end if;
  update public.world_mission_progress p set next_step = 0, updated_at = now()
    from public.world_missions m
    where m.slug = mission and p.mission_id = m.id and p.child_id = kid.id;
  return true;
end;
$$;
revoke all on function public.child_mission_restart(text, text) from public;
grant execute on function public.child_mission_restart(text, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- The first mission. Its definition must match
-- src/world/missions/a-seat-at-the-table.json exactly (a unit test checks).
-- Draft wording: published so it can be tested behind the academy_world flag.
-- ---------------------------------------------------------------------------
insert into public.world_missions (slug, title, program_slug, scene, is_premium, current_version, status)
values ('a-seat-at-the-table', 'A Seat at the Table', 'charm-school', 'restaurant', false, 1, 'published')
on conflict (slug) do nothing;

insert into public.world_mission_versions (mission_id, version, definition)
select m.id, 1, $mission${"slug":"a-seat-at-the-table","version":1,"title":"A Seat at the Table","status_note":"DRAFT WORDING for Jay's review. Based on the SAMPLE storybook text. Needs educator review before children use it.","program":"charm-school","storybook":"a-seat-at-the-table","scene":"restaurant","characters":["ms-grace"],"age_band":"6-11","minutes":8,"is_premium":false,"objective":"Practice being a kind, polite dinner guest: greet the host, set a place, use a napkin, order politely, wait for everyone and thank the cook.","assessment":"Each step checks one choice. A wrong choice gets a kind explanation and another try. Finishing shows practice, not mastery: the parent-verified Dining challenges do that.","accessibility":"Every step also works as picture cards in Classic Mode, with no 3D, no timers and no reading speed. Lines can be read aloud, repeated or skipped.","parent_follow_up":"Ask your child to set one place at your table tonight, and to say one thank-you to whoever cooked.","reward":{"stamp":"seat-at-the-table","title":"Seat at the Table stamp","icon":"🍽️"},"follow_up":{"title":"Try it at home","text":"Set the table for dinner tonight, just like you did here. Ask a grown-up to check it with you.","badge":"dining","number":1},"steps":[{"id":"welcome","type":"talk","animation":"wave","lines":["Good evening, and welcome to the Charm School Restaurant!","Tonight you are my special guest. A good guest is kind, calm and polite.","Let's practice together. Here, every try helps you learn."]},{"id":"greeting","type":"choose","prompt":"Ms. Grace smiles and says hello. What do you say?","choices":[{"id":"thanks","icon":"😊","text":"\"Good evening, Ms. Grace! Thank you for having me.\"","best":true,"response":"What a lovely greeting! A host feels happy when a guest says thank you."},{"id":"food","icon":"🍝","text":"\"Where's the food?\"","best":false,"response":"You might be hungry, and that's okay! First we greet our host, then we eat."},{"id":"nothing","icon":"🤐","text":"Look away and say nothing.","best":false,"response":"Saying hello can feel shy. A small smile and \"good evening\" is plenty. Want to try again?"}],"hint":"Which answer says hello and thank you?"},{"id":"set-table","type":"place","animation":"nod","prompt":"Your place is waiting. Tap a piece, then tap where it goes.","slots":[{"id":"left","label":"Left of the plate"},{"id":"napkin","label":"Far left, beside the fork"},{"id":"right-inner","label":"Right of the plate, next to it"},{"id":"right-outer","label":"Right, on the outside"},{"id":"top-right","label":"Above the knife"}],"items":[{"id":"fork","icon":"🍴","label":"Fork","slot":"left"},{"id":"knife","icon":"🔪","label":"Knife, blade facing the plate","slot":"right-inner"},{"id":"spoon","icon":"🥄","label":"Spoon","slot":"right-outer"},{"id":"glass","icon":"🥛","label":"Glass","slot":"top-right"},{"id":"napkin","icon":"🧻","label":"Napkin","slot":"napkin"}],"hint":"Fork and left both have four letters. Knife and right both have five!","explanation":"Fork on the left, knife and spoon on the right, glass above the knife. Beautiful!"},{"id":"napkin","type":"choose","prompt":"You sit down at your table. Where does your napkin go?","choices":[{"id":"lap","icon":"🧻","text":"On my lap.","best":true,"response":"Yes! A napkin on your lap catches crumbs and keeps you tidy."},{"id":"collar","icon":"🦸","text":"Tucked in my collar like a cape.","best":false,"response":"Very heroic! But at the table, heroes keep their capes on their laps."},{"id":"table","icon":"🍽️","text":"Left on the table.","best":false,"response":"Close! We use it once we sit down. Where would it catch the crumbs?"}],"hint":"Think about where crumbs fall when you eat."},{"id":"order","type":"choose","prompt":"The server asks what you would like. How do you ask?","choices":[{"id":"please","icon":"🙏","text":"\"May I please have the pasta? Thank you.\"","best":true,"response":"Perfect manners! Please and thank you make every meal nicer."},{"id":"now","icon":"😤","text":"\"Pasta. Now.\"","best":false,"response":"You said what you want, which is good! Adding please and thank you makes it kind."},{"id":"point","icon":"👉","text":"Point at the menu and say nothing.","best":false,"response":"Pointing can help, and using words helps even more. Can you ask with please?"}],"hint":"Which one has the two magic words?"},{"id":"wait","type":"pause","lines":["Your food is here, but your friends' plates are still coming.","Waiting can be hard. Let's take one slow breath together while everyone gets their food."],"button":"Everyone has their food"},{"id":"manners","type":"sequence","prompt":"Put the dinner in order. Tap them from first to last.","items":[{"id":"sit","icon":"🪑","text":"Sit down and put my napkin on my lap"},{"id":"wait","icon":"⏳","text":"Wait until everyone has their food"},{"id":"eat","icon":"🍝","text":"Take small bites and chew with my mouth closed"},{"id":"thank","icon":"💛","text":"Say thank you to the cook"}],"hint":"What happens before anyone eats? And what happens at the very end?","explanation":"Sit, wait, eat nicely, say thank you. That's a wonderful dinner guest!"},{"id":"salt","type":"choose","prompt":"You would like the salt, but it's at the other end of the table.","choices":[{"id":"ask","icon":"🧂","text":"\"Could you please pass the salt?\"","best":true,"response":"Exactly right. Asking someone to pass it keeps everyone's plates safe."},{"id":"reach","icon":"🙋","text":"Stretch across everyone's plates to grab it.","best":false,"response":"Oops, reaching across can knock things over. What could you ask instead?"},{"id":"without","icon":"🤷","text":"Just eat without it.","best":false,"response":"That's okay too! But it's fine to ask for things you need, kindly."}],"hint":"What could you ask someone to do?"},{"id":"reflect","type":"reflect","prompt":"Who would you like to thank after your next meal at home?","choices":[{"id":"cook","icon":"👩‍🍳","text":"Whoever cooked"},{"id":"grownup","icon":"🧑‍🍼","text":"My grown-up"},{"id":"family","icon":"👨‍👩‍👧","text":"Everyone at the table"}],"response":"That's a kind plan. A thank-you makes people feel seen."},{"id":"goodbye","type":"talk","animation":"nod","lines":["You were a wonderful dinner guest tonight!","You greeted your host, set your place, used your napkin, asked politely, waited for everyone and said thank you.","Here is your Seat at the Table stamp. Now try it at home tonight!"]}]}$mission$::jsonb
from public.world_missions m where m.slug = 'a-seat-at-the-table'
on conflict do nothing;

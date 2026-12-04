-- My Growth Journey, Phase Two (student side): the child's "My Adventure"
-- panel and first-visit welcome. The child device reads only the approved
-- plan's titles and links, never reasons, factors or onboarding answers.

alter table public.child_journey_profiles
  add column welcome_done_at timestamptz,
  -- Favorite interests the child picked in the welcome. They only add themes;
  -- they never change the parent's goals.
  add column favorites text[] not null default '{}' check (cardinality(favorites) <= 10);

-- ---------------------------------------------------------------------------
-- The approved plan as the child sees it.
-- ---------------------------------------------------------------------------
create or replace function public.child_adventure(token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  kid public.child_profiles;
  plan public.learning_plans;
  items jsonb;
  programs jsonb;
  milestones jsonb;
  resume jsonb;
begin
  select * into kid from public.child_session_child(token);
  if kid.id is null then
    return null;
  end if;
  select * into plan from public.learning_plans where child_id = kid.id and status = 'approved';
  if plan.id is null then
    return jsonb_build_object('has_plan', false);
  end if;

  select coalesce(jsonb_agg(row_to_json(x) order by x.horizon, x.sort_order), '[]'::jsonb) into items
  from (
    select
      i.id,
      i.kind,
      i.title,
      i.horizon,
      i.sort_order,
      i.is_premium,
      case i.kind
        when 'lesson' then '/student/lesson/' || substr(i.item_key, 8)
        when 'storybook' then '/student/book/' || substr(i.item_key, 11)
        when 'achievement' then '/student/achievements#challenge-' || substr(i.item_key, 13)
        when 'welcome' then '/student/welcome'
        else '/student'
      end as href,
      case
        when i.status = 'done' then 'done'
        when i.kind = 'lesson' and exists (
          select 1 from public.lesson_progress lp
          where lp.child_id = kid.id and lp.lesson_id::text = substr(i.item_key, 8) and lp.status = 'completed') then 'done'
        when i.kind = 'storybook' and exists (
          select 1 from public.storybook_progress sp join public.storybooks b on b.id = sp.storybook_id
          where sp.child_id = kid.id and b.slug = substr(i.item_key, 11) and sp.finished_at is not null) then 'done'
        when i.kind = 'achievement' then coalesce((
          select case s.status when 'approved' then 'done' when 'ready_for_review' then 'waiting' else 'started' end
          from public.achievement_submissions s
          where s.child_id = kid.id and s.achievement_id::text = substr(i.item_key, 13)), 'planned')
        when i.kind = 'welcome' and exists (
          select 1 from public.child_journey_profiles j where j.child_id = kid.id and j.welcome_done_at is not null) then 'done'
        else 'planned'
      end as state
    from public.learning_plan_items i
    where i.plan_id = plan.id and i.kind <> 'program' and i.status <> 'removed'
  ) x;

  select coalesce(jsonb_agg(jsonb_build_object(
      'title', i.title,
      'is_premium', i.is_premium,
      'place', (select cl.slug from public.campus_locations cl join public.programs p on p.id = cl.program_id
                where p.slug = i.program_slug and cl.is_visible limit 1),
      'color', (select p.accent_color from public.programs p where p.slug = i.program_slug)
    ) order by i.sort_order), '[]'::jsonb) into programs
  from public.learning_plan_items i
  where i.plan_id = plan.id and i.kind = 'program' and i.status <> 'removed';

  select coalesce(jsonb_agg(jsonb_build_object('title', m.child_title, 'horizon', m.horizon) order by m.horizon, m.sort_order), '[]'::jsonb)
  into milestones
  from public.learning_milestones m
  where m.plan_id = plan.id;

  -- "Keep going": the lesson or book the child most recently left unfinished.
  select to_jsonb(r) into resume from (
    select * from (
      select l.title, '/student/lesson/' || l.id as href, lp.started_at as at
      from public.lesson_progress lp join public.lessons l on l.id = lp.lesson_id
      where lp.child_id = kid.id and lp.status = 'started'
      union all
      select b.title, '/student/book/' || b.slug, sp.updated_at
      from public.storybook_progress sp join public.storybooks b on b.id = sp.storybook_id
      where sp.child_id = kid.id and sp.finished_at is null
    ) u order by at desc limit 1
  ) r;

  return jsonb_build_object(
    'has_plan', true,
    'welcome_done', exists (select 1 from public.child_journey_profiles j where j.child_id = kid.id and j.welcome_done_at is not null),
    'favorites', coalesce((select to_jsonb(j.favorites) from public.child_journey_profiles j where j.child_id = kid.id), '[]'::jsonb),
    -- Interest choices for the welcome's "pick your favorites" step (value and label only).
    'interests', coalesce((
      select jsonb_agg(jsonb_build_object('value', o ->> 'value', 'label', o ->> 'label'))
      from public.assessment_questions q
      join public.onboarding_versions v on v.id = q.version_id and v.status = 'published'
      cross join lateral jsonb_array_elements(q.options) o
      where q.key = 'interests' and o ->> 'value' <> 'other'), '[]'::jsonb),
    'items', items,
    'programs', programs,
    'milestones', milestones,
    'resume', resume
  );
end;
$$;
revoke all on function public.child_adventure(text) from public;
grant execute on function public.child_adventure(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- The child finishes (or skips) the welcome, optionally picking favorites.
-- Favorites must be interest options from the published questionnaire.
-- ---------------------------------------------------------------------------
create or replace function public.child_finish_welcome(token text, picks text[])
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  kid public.child_profiles;
  allowed text[];
  chosen text[];
begin
  select * into kid from public.child_session_child(token);
  if kid.id is null then
    return false;
  end if;
  if not exists (select 1 from public.learning_plans where child_id = kid.id and status = 'approved') then
    return false;
  end if;
  select coalesce(array_agg(o ->> 'value'), '{}') into allowed
  from public.assessment_questions q
  join public.onboarding_versions v on v.id = q.version_id and v.status = 'published'
  cross join lateral jsonb_array_elements(q.options) o
  where q.key = 'interests';
  select coalesce(array_agg(distinct p), '{}') into chosen
  from unnest(coalesce(picks, '{}')) p
  where p = any (allowed);
  chosen := chosen[1:10];
  insert into public.child_journey_profiles (child_id, household_id, favorites, welcome_done_at)
  values (kid.id, kid.household_id, chosen, now())
  on conflict (child_id) do update
    set favorites = excluded.favorites, welcome_done_at = excluded.welcome_done_at, updated_at = now();
  return true;
end;
$$;
revoke all on function public.child_finish_welcome(text, text[]) from public;
grant execute on function public.child_finish_welcome(text, text[]) to anon, authenticated;

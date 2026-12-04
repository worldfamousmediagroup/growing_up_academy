-- My Growth Journey, Phase Two: the administrator onboarding builder.
-- Versions move draft -> in_review -> published -> archived. Only a draft can
-- be edited; a reviewer publishes, which archives the previous live version.
-- Families already part-way through keep their saved answers.

-- ---------------------------------------------------------------------------
-- Only drafts can change. Seeding and these functions run without a signed-in
-- user (or as the definer) and are allowed through.
-- ---------------------------------------------------------------------------
create or replace function public.onboarding_draft_only()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v uuid := coalesce(new.version_id, old.version_id);
  s public.content_status;
begin
  if (select auth.uid()) is null or current_setting('app.onboarding_builder', true) = 'on' then
    return coalesce(new, old);
  end if;
  select status into s from public.onboarding_versions where id = v;
  if s is distinct from 'draft' then
    raise exception 'Only a draft onboarding version can be changed. Make a new draft first.' using errcode = '42501';
  end if;
  return coalesce(new, old);
end;
$$;

create trigger assessment_questions_draft_only before insert or update or delete on public.assessment_questions
  for each row execute function public.onboarding_draft_only();
create trigger assessment_categories_draft_only before insert or update or delete on public.assessment_categories
  for each row execute function public.onboarding_draft_only();
create trigger recommendation_rules_draft_only before insert or update or delete on public.recommendation_rules
  for each row execute function public.onboarding_draft_only();

-- ---------------------------------------------------------------------------
-- New draft copied from any version (usually the live one).
-- ---------------------------------------------------------------------------
create or replace function public.onboarding_copy_version(source uuid, new_name text)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  draft uuid;
begin
  if not public.has_staff_role('{content_editor}') then
    raise exception 'Only content editors can make a new onboarding draft.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.onboarding_versions where id = source) then
    raise exception 'Unknown version.' using errcode = 'P0002';
  end if;
  perform set_config('app.onboarding_builder', 'on', true);
  insert into public.onboarding_versions (version, name, status, is_sample, notes, created_by)
  select (select coalesce(max(version), 0) + 1 from public.onboarding_versions), left(btrim(new_name), 120), 'draft', v.is_sample,
         'Copied from version ' || v.version, (select auth.uid())
  from public.onboarding_versions v where v.id = source
  returning id into draft;

  insert into public.assessment_categories (version_id, key, letter, name, sensitive, min_age, sort_order)
  select draft, key, letter, name, sensitive, min_age, sort_order from public.assessment_categories where version_id = source;

  insert into public.assessment_questions (version_id, category_id, chapter, key, kind, prompt, prompt_older, options, objectives,
                                           is_standard, is_optional, is_sensitive, min_age, max_age, show_when, sort_order, archived_at)
  select draft, nc.id, q.chapter, q.key, q.kind, q.prompt, q.prompt_older, q.options, q.objectives,
         q.is_standard, q.is_optional, q.is_sensitive, q.min_age, q.max_age, q.show_when, q.sort_order, q.archived_at
  from public.assessment_questions q
  left join public.assessment_categories oc on oc.id = q.category_id
  left join public.assessment_categories nc on nc.version_id = draft and nc.key = oc.key
  where q.version_id = source;

  insert into public.recommendation_rules (version_id, weight_priorities, weight_practice, weight_readiness, weight_interests,
                                           weight_engagement, goal_rank_factor, max_programs, max_lessons_7_days, max_challenges_30_days)
  select draft, weight_priorities, weight_practice, weight_readiness, weight_interests, weight_engagement, goal_rank_factor,
         max_programs, max_lessons_7_days, max_challenges_30_days
  from public.recommendation_rules where version_id = source;

  perform set_config('app.onboarding_builder', 'off', true);
  perform public.log_audit('onboarding.version_copied', 'onboarding_version', draft::text, jsonb_build_object('source', source));
  return draft;
end;
$$;
revoke all on function public.onboarding_copy_version(uuid, text) from public, anon;
grant execute on function public.onboarding_copy_version(uuid, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Review workflow. Editors send a draft for review (and can take it back);
-- a reviewer publishes. Publishing archives the previous live version.
-- ---------------------------------------------------------------------------
create or replace function public.onboarding_set_status(target uuid, wanted public.content_status)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  cur public.content_status;
begin
  select status into cur from public.onboarding_versions where id = target for update;
  if cur is null then
    raise exception 'Unknown version.' using errcode = 'P0002';
  end if;
  if cur = 'draft' and wanted = 'in_review' and public.has_staff_role('{content_editor}') then
    null;
  elsif cur = 'in_review' and wanted = 'draft' and public.has_staff_role('{content_editor,content_reviewer}') then
    null;
  elsif cur = 'in_review' and wanted = 'published' and public.has_staff_role('{content_reviewer}') then
    if not exists (select 1 from public.assessment_questions where version_id = target and archived_at is null and kind = 'rank' and key = 'goals') then
      raise exception 'A version needs the goals question before it can be published.' using errcode = '23514';
    end if;
    if not exists (select 1 from public.recommendation_rules where version_id = target) then
      raise exception 'A version needs recommendation weights before it can be published.' using errcode = '23514';
    end if;
    update public.onboarding_versions set status = 'archived', updated_at = now() where status = 'published';
    update public.onboarding_versions set published_at = now() where id = target;
  else
    raise exception 'That status change is not allowed for your role.' using errcode = '42501';
  end if;
  update public.onboarding_versions set status = wanted, updated_at = now() where id = target;
  perform public.log_audit('onboarding.version_' || wanted::text, 'onboarding_version', target::text, jsonb_build_object('from', cur));
  return true;
end;
$$;
revoke all on function public.onboarding_set_status(uuid, public.content_status) from public, anon;
grant execute on function public.onboarding_set_status(uuid, public.content_status) to authenticated;

-- ---------------------------------------------------------------------------
-- Completion and drop-off counts for staff. Totals only: no family, child or
-- answer is ever returned.
-- ---------------------------------------------------------------------------
create or replace function public.onboarding_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.has_staff_role('{content_editor,content_reviewer}') then
    raise exception 'Staff only.' using errcode = '42501';
  end if;
  return jsonb_build_object(
    'versions', coalesce((
      select jsonb_agg(jsonb_build_object(
        'version_id', v.id,
        'started', (select count(*) from public.onboarding_sessions s where s.version_id = v.id),
        'completed', (select count(*) from public.onboarding_sessions s where s.version_id = v.id and s.status = 'completed'),
        'in_progress', (select count(*) from public.onboarding_sessions s where s.version_id = v.id and s.status = 'in_progress'
                          and s.updated_at > now() - interval '14 days'),
        'stopped', (select count(*) from public.onboarding_sessions s where s.version_id = v.id
                      and (s.status = 'abandoned' or (s.status = 'in_progress' and s.updated_at <= now() - interval '14 days'))),
        'deep', (select count(*) from public.onboarding_sessions s where s.version_id = v.id and s.depth = 'deep')
      )) from public.onboarding_versions v), '[]'::jsonb),
    -- Where unfinished onboardings stopped, by screen.
    'stopped_at', coalesce((
      select jsonb_object_agg(step, n) from (
        select s.current_step as step, count(*) as n from public.onboarding_sessions s
        where s.status = 'in_progress' group by s.current_step
      ) x), '{}'::jsonb)
  );
end;
$$;
revoke all on function public.onboarding_stats() from public, anon;
grant execute on function public.onboarding_stats() to authenticated;

-- Redesign Phase 1 (student dashboard): the child's goal list also returns goals
-- a grown-up marked achieved in the last 30 days, flagged achieved = true, so the
-- dashboard can show a green check. Only a grown-up can mark a goal achieved;
-- nothing here lets a child change a goal. Active goals keep their order first.
create or replace function public.child_learning_profile(token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'profile', (select to_jsonb(p) - 'household_id' - 'updated_by' - 'created_at' - 'updated_at'
                from public.learning_profiles p where p.child_id = c.id),
    'support', coalesce((select jsonb_object_agg(pr.slug, s.level)
                         from public.support_levels s join public.programs pr on pr.id = s.program_id
                         where s.child_id = c.id), '{}'::jsonb),
    'goals', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'title', g.title) order by g.rank nulls last, g.created_at)
                       from public.learning_goals g where g.child_id = c.id and g.status = 'active'), '[]'::jsonb),
    'achieved_goals', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'title', g.title) order by g.achieved_at desc)
                       from public.learning_goals g
                       where g.child_id = c.id and g.status = 'achieved' and g.achieved_at > now() - interval '30 days'), '[]'::jsonb)
  )
  from public.child_session_child(token) c
  where c.id is not null;
$$;
revoke all on function public.child_learning_profile(text) from public;
grant execute on function public.child_learning_profile(text) to anon, authenticated;

-- My Growth Journey, Phase Three: how a lesson felt.
--
-- After finishing a lesson a child can tap "Too easy", "Just right" or "Too
-- hard". Nothing changes on the child's side. The parent's Growth Journey tab
-- turns a pattern of taps into a suggestion with its reasons; the plan only
-- changes when the parent builds a new plan and approves it.

create table public.lesson_feelings (
  child_id uuid not null references public.child_profiles (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  household_id uuid not null references public.households (id) on delete cascade,
  feeling text not null check (feeling in ('too_easy', 'just_right', 'too_hard')),
  created_at timestamptz not null default now(),
  primary key (child_id, lesson_id)
);
create index lesson_feelings_child_idx on public.lesson_feelings (child_id, created_at desc);
create index lesson_feelings_household_idx on public.lesson_feelings (household_id);
create trigger lesson_feelings_household before insert or update on public.lesson_feelings
  for each row execute function public.check_progress_household();

alter table public.lesson_feelings enable row level security;
-- Household adults read them; children write only through the function below.
create policy lesson_feelings_read on public.lesson_feelings for select to authenticated
  using (public.is_household_member(household_id));
grant select on public.lesson_feelings to authenticated;

-- The child's tap, from the child's device. Only for a lesson the child finished.
create or replace function public.child_lesson_feeling(token text, lesson uuid, feeling text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  kid public.child_profiles;
begin
  if feeling not in ('too_easy', 'just_right', 'too_hard') then
    return false;
  end if;
  kid := public.child_session_child(token);
  if kid.id is null or not exists (
    select 1 from public.lesson_progress p where p.child_id = kid.id and p.lesson_id = lesson and p.status = 'completed'
  ) then
    return false;
  end if;
  insert into public.lesson_feelings (child_id, lesson_id, household_id, feeling)
  values (kid.id, lesson, kid.household_id, feeling)
  on conflict (child_id, lesson_id) do update set feeling = excluded.feeling, created_at = now();
  return true;
end;
$$;
revoke execute on function public.child_lesson_feeling(text, uuid, text) from public;
grant execute on function public.child_lesson_feeling(text, uuid, text) to anon, authenticated;

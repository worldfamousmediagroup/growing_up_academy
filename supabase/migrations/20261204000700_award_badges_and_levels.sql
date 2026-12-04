-- Badges and levels are awarded by the database, never by the client: when a
-- parent approves an achievement, the child earns the badge once enough of its
-- achievements are approved, and a level once enough achievements overall are.

create or replace function public.award_on_approval()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  the_badge uuid;
  needed int;
  approved_in_badge int;
  approved_total int;
  badge_total int;
  lvl record;
begin
  if new.status <> 'approved' or (tg_op = 'UPDATE' and old.status = 'approved') then
    return new;
  end if;

  select a.badge_id, b.required_count into the_badge, needed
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

  select count(*) into approved_total
    from public.achievement_submissions s
    where s.child_id = new.child_id and s.status in ('approved', 'completed');
  select count(*) into badge_total from public.badge_awards w where w.child_id = new.child_id;

  for lvl in
    select l.id, l.required_verified, l.requires_all_badges, l.achievement_program_id from public.levels l
  loop
    if approved_total >= lvl.required_verified and (
      not lvl.requires_all_badges
      or badge_total >= (select count(*) from public.badges b where b.achievement_program_id = lvl.achievement_program_id)
    ) then
      insert into public.level_awards (child_id, level_id, household_id)
      values (new.child_id, lvl.id, new.household_id)
      on conflict do nothing;
    end if;
  end loop;
  return new;
end;
$$;

create trigger achievement_submissions_award after insert or update of status on public.achievement_submissions
  for each row execute function public.award_on_approval();

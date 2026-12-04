-- Staff powers apply only to sessions that completed multi-factor sign-in
-- (Supabase sets aal = 'aal2' in the access token after a TOTP check).
create or replace function public.has_staff_role(wanted public.staff_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2'
    and exists (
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
  select coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2'
    and exists (select 1 from public.staff_roles s where s.user_id = (select auth.uid()));
$$;

-- Lets the app check staff membership before MFA, to send staff to the MFA step.
create or replace function public.my_staff_roles()
returns public.staff_role[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(array_agg(role), '{}') from public.staff_roles where user_id = (select auth.uid());
$$;
grant execute on function public.my_staff_roles() to authenticated;

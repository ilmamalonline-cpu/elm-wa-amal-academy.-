-- PROPOSED, NOT APPLIED. Needs the owner's approval before it runs anywhere.
--
-- Problem: academy_enforce_registration_mode refuses every insert into
-- auth.users whose address is not the owner's while signup_mode = 'owner_only'.
-- That also refuses accounts the server creates for students, and any teacher
-- or guardian an administrator provisions, so the student invite route fails
-- with ACADEMY_REGISTRATION_OWNER_ONLY.
--
-- Fix: keep the public gate exactly as it is, but let through the accounts the
-- server creates itself, identified by the reserved student address and the
-- academy_role = 'student' app metadata set in app/api/student-invite/route.ts.
-- Nothing else changes: a public sign-up still has neither marker.

create or replace function public.academy_enforce_registration_mode()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
declare
  v_mode text;
  v_owner_email text;
begin
  -- Server-created student accounts carry a reserved internal address.
  if new.email like '%@students.elmwaamal.invalid'
     and coalesce(new.raw_app_meta_data ->> 'academy_role', '') = 'student' then
    return new;
  end if;

  select s.signup_mode, s.owner_email into v_mode, v_owner_email
  from public.academy_platform_settings s
  where s.id is true;

  if not found or v_mode = 'closed' then
    raise exception 'ACADEMY_REGISTRATION_CLOSED' using errcode = 'P0001';
  end if;

  if v_mode = 'owner_only'
     and lower(coalesce(new.email, '')) <> lower(coalesce(v_owner_email, '')) then
    raise exception 'ACADEMY_REGISTRATION_OWNER_ONLY' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

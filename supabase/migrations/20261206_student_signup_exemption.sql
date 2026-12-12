-- APPLIED to the preview project dyyvpcntbbuzskiidb on 2026-12-06.
-- Not applied to production.
--
-- Problem: academy_enforce_registration_mode refuses every insert into
-- auth.users whose address is not the owner's while signup_mode = 'owner_only'.
-- That also refuses the accounts the server creates for students, so the
-- student invitation route fails with ACADEMY_REGISTRATION_OWNER_ONLY, and no
-- teacher or guardian can be provisioned by an administrator either.
--
-- Fix: keep the public gate exactly as it is, and let through only addresses
-- the server has reserved in advance. app/api/student-invite/route.ts calls
-- academy_reserve_student_address() with the exact address it is about to
-- create, then creates the user; the trigger consumes the reservation, so each
-- one works once.
--
-- Why a reservation rather than a marker on the row: measured on the live
-- project, at BEFORE INSERT time GoTrue has not yet written app_metadata, has
-- not set email_confirmed_at, and has already generated a bcrypt password hash
-- even when no password was supplied. None of those can identify a
-- server-created account. A reservation held in a private table can, and only
-- the service role can create one.

create table if not exists private.student_signup_allowlist (
  email text primary key,
  created_at timestamptz not null default now()
);

alter table private.student_signup_allowlist enable row level security;
alter table private.student_signup_allowlist force row level security;
revoke all on private.student_signup_allowlist from public, anon, authenticated;

create or replace function public.academy_reserve_student_address(p_email text)
returns boolean
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  if p_email is null or lower(p_email) not like '%@students.elmwaamal.invalid' then
    raise exception 'reserved_address_required' using errcode = '22023';
  end if;
  -- A reservation is only useful for the seconds between reserving and
  -- creating, so anything older is dropped rather than left to accumulate.
  delete from private.student_signup_allowlist where created_at < now() - interval '1 day';
  insert into private.student_signup_allowlist (email, created_at)
  values (lower(p_email), now())
  on conflict (email) do update set created_at = now();
  return true;
end;
$$;

revoke all on function public.academy_reserve_student_address(text) from public, anon, authenticated;
grant execute on function public.academy_reserve_student_address(text) to service_role;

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
  -- A server-reserved student address passes once. The public sign-up form can
  -- never reserve one, because reserving needs the service role.
  if new.email like '%@students.elmwaamal.invalid' then
    delete from private.student_signup_allowlist where email = lower(new.email);
    if found then
      return new;
    end if;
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

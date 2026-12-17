-- APPLIED to the preview project on 2026-12-17 (owner's approval, 2026-12-17
-- 14:17 EET) and recorded as 20261217142100 in
-- supabase_migrations.schema_migrations. Production is not in scope for it and
-- was not touched.
--
-- Verification run right after it was applied, against the live preview
-- project, every check inside a transaction that was rolled back:
--   * the function and the trigger exist; the trigger fires BEFORE INSERT OR
--     UPDATE on public.academy_guardians, for each row.
--   * negative: a throwaway auth user holding a row in
--     private.student_login_credentials, switched to the authenticated role
--     with its own JWT claims, was refused when inserting its own guardian row:
--     ERROR 42501 ACADEMY_STUDENT_ACCOUNT_CANNOT_HOLD_GUARDIAN_PROFILE.
--   * positive: the existing guardian, as the authenticated role with its own
--     claims, still updated its own row (1 row), so ordinary guardian writes
--     are untouched.
--   * row counts before and after: 1 auth user, 1 guardian, 2 children, 0
--     student credentials, 0 reservations — unchanged.
-- The file stays idempotent, so re-running it is a no-op.
--
-- Finding it answers: the signup reservation is keyed on the address suffix,
-- so an address reserved for a student can create any kind of account. The
-- reservation is private.student_signup_allowlist, and the only way past the
-- registration gate for a non-owner address is a row in it.
--
-- Why the marker cannot be checked at the insert: academy_enforce_registration_mode
-- runs BEFORE INSERT on auth.users, and at that moment there is nothing on the
-- row that says what kind of account it is meant to be. Measured on the live
-- project on 2026-12-06: GoTrue has not yet written app_metadata (the row shows
-- only provider and providers), has not set email_confirmed_at, and has already
-- generated a bcrypt password hash even when no password was supplied. The
-- student invite route does pass app_metadata { academy_role: 'student' }, but
-- that value lands after the insert, so a trigger at BEFORE INSERT cannot read
-- it. Account kind in this schema is not a property of auth.users at all: it is
-- decided afterwards, by which profile row exists.
--
-- So the reservation stays as it is, and it is already the tightest control
-- that point allows: service role only, one exact address, one use, one day.
-- What is not closed is the step after creation. Any authenticated account,
-- including a student login, can insert its own row into
-- public.academy_guardians, because the policy academy_guardians_insert_own
-- allows id = auth.uid(). Once that row exists the same account can create
-- children, learning plans and practice entries under itself through
-- academy_children_insert_own and the guardian policies. Nothing in the
-- application offers this to a student; the Data API does.
--
-- This file closes that step. A student login account can never hold a guardian
-- profile, whoever tries to create it. Teachers need no equivalent guard
-- because no policy lets an authenticated caller insert a teacher row, and
-- admins are closed by academy_admins_owner_bootstrap, which requires
-- academy_is_owner_account().
--
-- Validated on 2026-12-08 against the preview project inside transactions that
-- were rolled back, so nothing persisted: the file installs without error, a
-- normal guardian write still succeeds, and the same write from an account that
-- holds a student credential is refused with the message below. The function
-- and the trigger did not exist afterwards and the row counts were unchanged.
--
-- The guard reads a private table, which the caller cannot reach, so it is a
-- SECURITY DEFINER function owned by postgres with search_path pinned, matching
-- every other guard in this schema.

begin;

create or replace function public.academy_student_role_boundary()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  if exists (
    select 1
    from private.student_login_credentials c
    where c.auth_user_id = new.id
  ) then
    raise exception 'ACADEMY_STUDENT_ACCOUNT_CANNOT_HOLD_GUARDIAN_PROFILE'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke all on function public.academy_student_role_boundary() from public, anon, authenticated;

drop trigger if exists academy_student_role_boundary on public.academy_guardians;
create trigger academy_student_role_boundary
  before insert or update on public.academy_guardians
  for each row execute function public.academy_student_role_boundary();

commit;

-- How to verify it once applied, against the live project. Switch to the
-- authenticated role with the subject's claims, as PostgREST does, and roll
-- back so nothing is written.
--
-- 1. A student account inserting its own guardian row:
--      insert into public.academy_guardians (id, display_name, locale, consent_version, consented_at)
--      values (auth.uid(), 'x', 'ar', 'v1', now());
--    expect 42501 ACADEMY_STUDENT_ACCOUNT_CANNOT_HOLD_GUARDIAN_PROFILE
-- 2. An ordinary guardian inserting its own row still succeeds (1 row).
-- 3. The service role inserting a guardian row for a child account is refused
--    the same way, which is the point: the kind of account decides, not the
--    caller.
--
-- Rollback:
--   drop trigger if exists academy_student_role_boundary on public.academy_guardians;
--   drop function if exists public.academy_student_role_boundary();

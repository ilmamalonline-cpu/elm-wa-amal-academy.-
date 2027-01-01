-- NOT APPLIED to any Supabase project. Executed only on a disposable local
-- PostgreSQL (PGlite) with a stand-in for the auth schema.
--
-- The app records practiced_on as today's date in Africa/Cairo. The guard
-- compared it with current_date on a UTC server, so every entry made between
-- midnight and 02:00 (03:00 in summer) Cairo time was refused as "in the
-- future". The guard now uses the same calendar as the app. Cairo is never
-- behind UTC, so no date that was accepted before is refused now.
--
-- Rollback: re-run the function definition from 20261116.

begin;

create or replace function public.academy_practice_entries_check_date()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  if new.practiced_on > (now() at time zone 'Africa/Cairo')::date then
    raise exception 'practiced_on must not be in the future' using errcode = '23514';
  end if;
  return new;
end;
$$;

commit;

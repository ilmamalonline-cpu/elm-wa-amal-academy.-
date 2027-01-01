-- NOT APPLIED to any Supabase project. Executed only on a disposable local
-- PostgreSQL (PGlite) with a stand-in for the auth schema.
--
-- 20261116 and 20261128 reference academy_guardians and academy_children, but
-- the repository only created them later, in 20261207. A fresh database could
-- not be built by applying the files in order. This creates the two tables
-- first, with the same definitions as 20261207.
--
-- On a database that already has them this changes nothing. RLS is enabled with
-- no policy, so the tables deny client access until 20261207 adds the policies.
--
-- `supabase db push` refuses a version older than the last applied one unless
-- --include-all is passed. Check `supabase migration list` first.

begin;

create table if not exists public.academy_guardians (
  id uuid primary key references auth.users(id) on delete restrict,
  display_name text not null check (length(trim(display_name)) between 1 and 200),
  locale text not null check (locale in ('ar', 'en')),
  consent_version text not null check (length(trim(consent_version)) between 1 and 100),
  consented_at timestamptz not null
);

create table if not exists public.academy_children (
  id uuid primary key default extensions.gen_random_uuid(),
  guardian_id uuid not null references public.academy_guardians(id) on delete cascade,
  display_name text not null check (length(trim(display_name)) between 1 and 200),
  birth_year integer not null check (birth_year >= 2000),
  created_at timestamptz not null default now()
);

alter table public.academy_guardians enable row level security;
alter table public.academy_children enable row level security;

commit;

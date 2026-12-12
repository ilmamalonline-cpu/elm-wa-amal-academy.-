-- APPLIED to the preview project on 2026-12-08 and recorded as
-- 20261208143600 in supabase_migrations.schema_migrations. Written so a fresh
-- database can be built from the repository alone; every statement is guarded,
-- so re-running it against a database that already has the objects is a no-op.
--
-- The repository could not rebuild the schema it depends on: academy_guardians
-- and academy_children were created by four migrations that exist only in the
-- live project (20261021150827, 20261021190136, 20261023083713,
-- 20261023090423), and their own-row policies came from those same migrations.
-- Everything else the live project runs is already in this repository.
--
-- Every statement is idempotent, so applying it to a database that already has
-- these objects changes nothing. The definitions below were read back from the
-- live preview project on 2026-12-06, not reconstructed from memory.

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

-- The own-row policies. Written one at a time, each guarded, so re-running this
-- file on the live database is a no-op.
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'academy_guardians' and policyname = 'academy_guardians_select_own') then
    create policy academy_guardians_select_own on public.academy_guardians for select to authenticated using (id = auth.uid());
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'academy_guardians' and policyname = 'academy_guardians_insert_own') then
    create policy academy_guardians_insert_own on public.academy_guardians for insert to authenticated with check (id = auth.uid());
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'academy_guardians' and policyname = 'academy_guardians_update_own') then
    create policy academy_guardians_update_own on public.academy_guardians for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
  end if;

  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'academy_children' and policyname = 'academy_children_select_own') then
    create policy academy_children_select_own on public.academy_children for select to authenticated using (guardian_id = auth.uid());
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'academy_children' and policyname = 'academy_children_insert_own') then
    create policy academy_children_insert_own on public.academy_children for insert to authenticated with check (guardian_id = auth.uid());
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'academy_children' and policyname = 'academy_children_update_own') then
    create policy academy_children_update_own on public.academy_children for update to authenticated using (guardian_id = auth.uid()) with check (guardian_id = auth.uid());
  end if;

  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'academy_learning_plans' and policyname = 'academy_learning_plans_select_own') then
    create policy academy_learning_plans_select_own on public.academy_learning_plans for select to authenticated
      using (guardian_id = auth.uid() and exists (select 1 from public.academy_children c where c.id = academy_learning_plans.child_id and c.guardian_id = auth.uid()));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'academy_learning_plans' and policyname = 'academy_learning_plans_insert_own') then
    create policy academy_learning_plans_insert_own on public.academy_learning_plans for insert to authenticated
      with check (guardian_id = auth.uid() and exists (select 1 from public.academy_children c where c.id = academy_learning_plans.child_id and c.guardian_id = auth.uid()));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'academy_learning_plans' and policyname = 'academy_learning_plans_update_own') then
    create policy academy_learning_plans_update_own on public.academy_learning_plans for update to authenticated
      using (guardian_id = auth.uid() and exists (select 1 from public.academy_children c where c.id = academy_learning_plans.child_id and c.guardian_id = auth.uid()))
      with check (guardian_id = auth.uid() and exists (select 1 from public.academy_children c where c.id = academy_learning_plans.child_id and c.guardian_id = auth.uid()));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'academy_learning_plans' and policyname = 'academy_learning_plans_delete_own') then
    create policy academy_learning_plans_delete_own on public.academy_learning_plans for delete to authenticated
      using (guardian_id = auth.uid() and exists (select 1 from public.academy_children c where c.id = academy_learning_plans.child_id and c.guardian_id = auth.uid()));
  end if;

  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'academy_practice_entries' and policyname = 'academy_practice_entries_select_own') then
    create policy academy_practice_entries_select_own on public.academy_practice_entries for select to authenticated
      using (guardian_id = auth.uid() and exists (select 1 from public.academy_children c where c.id = academy_practice_entries.child_id and c.guardian_id = auth.uid()));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'academy_practice_entries' and policyname = 'academy_practice_entries_insert_own') then
    create policy academy_practice_entries_insert_own on public.academy_practice_entries for insert to authenticated
      with check (guardian_id = auth.uid() and exists (select 1 from public.academy_children c where c.id = academy_practice_entries.child_id and c.guardian_id = auth.uid()));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'academy_practice_entries' and policyname = 'academy_practice_entries_update_own') then
    create policy academy_practice_entries_update_own on public.academy_practice_entries for update to authenticated
      using (guardian_id = auth.uid() and exists (select 1 from public.academy_children c where c.id = academy_practice_entries.child_id and c.guardian_id = auth.uid()))
      with check (guardian_id = auth.uid() and exists (select 1 from public.academy_children c where c.id = academy_practice_entries.child_id and c.guardian_id = auth.uid()));
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'academy_practice_entries' and policyname = 'academy_practice_entries_delete_own') then
    create policy academy_practice_entries_delete_own on public.academy_practice_entries for delete to authenticated
      using (guardian_id = auth.uid() and exists (select 1 from public.academy_children c where c.id = academy_practice_entries.child_id and c.guardian_id = auth.uid()));
  end if;
end $$;

-- The id-immutability guard on academy_guardians. The function body below is
-- copied byte for byte from the live project so that re-running this file
-- against it replaces the function with an identical one.
create or replace function public.academy_guardians_immutable_id()
returns trigger
language plpgsql
set search_path to 'pg_catalog'
as $function$
BEGIN
  IF NEW.id IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'guardian id is immutable' USING ERRCODE = '22023';
  END IF;
  RETURN NEW;
END;
$function$;

do $$
begin
  if not exists (
    select 1 from pg_trigger
    where tgname = 'academy_guardians_id_guard'
      and tgrelid = 'public.academy_guardians'::regclass
  ) then
    create trigger academy_guardians_id_guard
      before update of id on public.academy_guardians
      for each row execute function public.academy_guardians_immutable_id();
  end if;
end $$;

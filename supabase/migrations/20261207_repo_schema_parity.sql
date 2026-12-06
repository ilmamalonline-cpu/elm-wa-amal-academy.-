-- PROPOSED, NOT APPLIED. Written so a fresh database can be built from the
-- repository alone.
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

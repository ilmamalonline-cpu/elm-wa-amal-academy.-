-- NOT APPLIED to any Supabase project. Executed only on a disposable local
-- PostgreSQL (PGlite) with a stand-in for the auth schema.
--
-- 1. Supabase grants ALL on new public tables. DELETE was revoked earlier, but
--    TRUNCATE, which row level security does not filter, REFERENCES and TRIGGER
--    remain. The Data API does not expose them; this is defence in depth.
--    Signed-out visitors need nothing on these tables at all.
-- 2. follow_up_note was limited only by the browser's textarea. NOT VALID
--    enforces the limit on new writes without scanning or rejecting old rows.
--    Before applying, check:
--      select count(*) from public.academy_individual_lessons
--      where length(follow_up_note) > 1000;
--    A row over the limit could no longer be updated until it is shortened.

begin;

revoke all on table
  public.academy_guardians,
  public.academy_children,
  public.academy_learning_plans,
  public.academy_practice_entries,
  public.academy_teachers,
  public.academy_teacher_assignments,
  public.academy_individual_lessons
from public, anon;

revoke truncate, references, trigger on table
  public.academy_guardians,
  public.academy_children,
  public.academy_learning_plans,
  public.academy_practice_entries,
  public.academy_teachers,
  public.academy_teacher_assignments,
  public.academy_individual_lessons
from authenticated;

-- Earlier files grant the other five tables explicitly, but these two relied on
-- Supabase's default privileges. Without those the check below would stop here.
-- Row level security still decides which rows a guardian can reach.
grant select, insert, update on table
  public.academy_guardians,
  public.academy_children
to authenticated;

do $$
declare
  v_table text;
begin
  foreach v_table in array array[
    'public.academy_guardians',
    'public.academy_children',
    'public.academy_learning_plans',
    'public.academy_practice_entries',
    'public.academy_teachers',
    'public.academy_teacher_assignments',
    'public.academy_individual_lessons'
  ] loop
    if pg_catalog.has_table_privilege('authenticated', v_table, 'TRUNCATE')
       or pg_catalog.has_table_privilege('anon', v_table, 'SELECT') then
      raise exception 'client privileges remain on %', v_table;
    end if;
    -- Signed-in users must keep their own access; if it only came through
    -- PUBLIC, stop and roll the whole file back.
    if not pg_catalog.has_table_privilege('authenticated', v_table, 'SELECT') then
      raise exception 'authenticated would lose SELECT on %', v_table;
    end if;
  end loop;

  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid = 'public.academy_individual_lessons'::regclass
      and conname = 'academy_individual_lessons_follow_up_note_length'
  ) then
    alter table public.academy_individual_lessons
      add constraint academy_individual_lessons_follow_up_note_length
      check (length(follow_up_note) <= 1000) not valid;
  end if;
end;
$$;

commit;

-- Tighten the table privileges that Supabase hands out by default.
--
-- Supabase grants ALL on every public table to `anon` and `authenticated`.
-- For the platform tables that means TRUNCATE, REFERENCES and TRIGGER as well,
-- and for `academy_platform_settings` a full write grant on a table that no
-- client is supposed to touch at all (the registration gate reads it inside a
-- security-definer function). RLS already blocks the rows, but the grants are
-- the first line and there is no reason to keep them wide.
--
-- What each role actually needs, from the code:
--   academy_admins            select own row + insert the owner bootstrap row
--   academy_teacher_invites   select/insert from the admin workspace
--   academy_platform_settings nothing from the client
--
-- Idempotent: safe to re-run.

begin;

revoke all on public.academy_platform_settings from anon, authenticated;
revoke all on public.academy_admins from anon, authenticated;
revoke all on public.academy_teacher_invites from anon, authenticated;

grant select, insert on public.academy_admins to authenticated;
grant select, insert on public.academy_teacher_invites to authenticated;

commit;

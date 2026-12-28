-- Now that invitations are created by academy_create_teacher_invite, nothing
-- the browser does needs the table itself. Signed-in users keep read access to
-- the columns the panel shows and lose the rest, including token_hash, and
-- they lose INSERT: the function is the only way in.

revoke select, insert, update, delete on public.academy_teacher_invites from authenticated;

grant select (
  id,
  invited_email,
  display_name,
  created_at,
  expires_at,
  accepted_at,
  created_by
) on public.academy_teacher_invites to authenticated;

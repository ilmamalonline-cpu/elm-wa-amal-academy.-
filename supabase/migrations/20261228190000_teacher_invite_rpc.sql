-- Creating a teacher invitation used to be an INSERT straight from the admin's
-- browser, which meant the table had to stay readable by every signed-in user
-- and the invitation's token hash travelled back in the response.
--
-- This function does the write instead: it checks that the caller is an
-- academy administrator, stores the row, and returns only the columns the
-- panel shows. Nothing here can return token_hash, so the table itself can be
-- closed to signed-in users in the next migration.

create or replace function public.academy_create_teacher_invite(
  p_invited_email text,
  p_display_name text,
  p_token_hash text,
  p_expires_at timestamptz
) returns table (
  id uuid,
  invited_email text,
  display_name text,
  created_at timestamptz,
  expires_at timestamptz,
  accepted_at timestamptz
)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_actor uuid := auth.uid();
begin
  if v_actor is null or not exists (select 1 from public.academy_admins a where a.id = v_actor) then
    raise exception 'not_admin' using errcode = '42501';
  end if;
  if coalesce(btrim(p_invited_email), '') = '' or coalesce(btrim(p_display_name), '') = '' then
    raise exception 'invalid_invite' using errcode = '22023';
  end if;
  return query
    insert into public.academy_teacher_invites as t
      (invited_email, display_name, token_hash, created_by, expires_at)
    values
      (lower(btrim(p_invited_email)), btrim(p_display_name), p_token_hash, v_actor, p_expires_at)
    returning t.id, t.invited_email, t.display_name, t.created_at, t.expires_at, t.accepted_at;
end;
$$;

revoke all on function public.academy_create_teacher_invite(text, text, text, timestamptz) from public, anon;
grant execute on function public.academy_create_teacher_invite(text, text, text, timestamptz) to authenticated;

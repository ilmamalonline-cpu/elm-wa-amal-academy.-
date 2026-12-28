-- The platform keeps an audit trail in private.account_audit_log (actor, action,
-- subject, detail). Student account events already write there; the
-- administration actions did not. This adds one trigger function and attaches
-- it to the tables an administrator can change, so every one of those writes
-- lands in the same log with the acting user from auth.uid().
--
-- The function is SECURITY DEFINER because the log lives in the private schema,
-- which no browser role can reach. It never raises: a failed audit write must
-- not roll back the action it describes, so problems are swallowed and the
-- action stands.

create or replace function private.academy_audit_admin_action()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
declare
  v_action text;
  v_child uuid;
  v_detail jsonb := '{}'::jsonb;
begin
  if tg_table_name = 'academy_teacher_invites' and tg_op = 'INSERT' then
    v_action := 'teacher_invite_created';
    v_detail := jsonb_build_object('invite_id', new.id, 'invited_email', new.invited_email, 'display_name', new.display_name);
  elsif tg_table_name = 'academy_admins' and tg_op = 'INSERT' then
    v_action := 'admin_added';
    v_detail := jsonb_build_object('admin_id', new.id);
  elsif tg_table_name = 'academy_admins' and tg_op = 'DELETE' then
    v_action := 'admin_removed';
    v_detail := jsonb_build_object('admin_id', old.id);
  elsif tg_table_name = 'academy_teachers' and tg_op = 'UPDATE' and new.status is distinct from old.status then
    v_action := case new.status when 'suspended' then 'teacher_suspended' when 'active' then 'teacher_reactivated' else 'teacher_status_changed' end;
    v_detail := jsonb_build_object('teacher_id', new.id, 'from', old.status, 'to', new.status);
  elsif tg_table_name = 'academy_teacher_assignments' and tg_op = 'INSERT' then
    v_action := 'teacher_assigned';
    v_child := new.child_id;
    v_detail := jsonb_build_object('teacher_id', new.teacher_id, 'status', new.status);
  elsif tg_table_name = 'academy_teacher_assignments' and tg_op = 'UPDATE' and new.status is distinct from old.status then
    v_action := 'teacher_assignment_changed';
    v_child := new.child_id;
    v_detail := jsonb_build_object('teacher_id', new.teacher_id, 'from', old.status, 'to', new.status);
  else
    return coalesce(new, old);
  end if;

  begin
    insert into private.account_audit_log (actor_id, action, child_id, detail)
    values (auth.uid(), v_action, v_child, v_detail);
  exception when others then
    null;
  end;
  return coalesce(new, old);
end;
$$;

revoke all on function private.academy_audit_admin_action() from public, anon, authenticated;

drop trigger if exists academy_teacher_invites_audit on public.academy_teacher_invites;
create trigger academy_teacher_invites_audit after insert on public.academy_teacher_invites
  for each row execute function private.academy_audit_admin_action();

drop trigger if exists academy_admins_audit on public.academy_admins;
create trigger academy_admins_audit after insert or delete on public.academy_admins
  for each row execute function private.academy_audit_admin_action();

drop trigger if exists academy_teachers_audit on public.academy_teachers;
create trigger academy_teachers_audit after update on public.academy_teachers
  for each row execute function private.academy_audit_admin_action();

drop trigger if exists academy_teacher_assignments_audit on public.academy_teacher_assignments;
create trigger academy_teacher_assignments_audit after insert or update on public.academy_teacher_assignments
  for each row execute function private.academy_audit_admin_action();

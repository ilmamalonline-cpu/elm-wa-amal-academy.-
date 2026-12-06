-- APPLIED to the preview project dyyvpcntbbwbuzskiidb on 2026-12-06, recorded
-- in supabase_migrations.schema_migrations as version 20261206083140.
-- Not applied to production.
-- Additive only: creates a private schema and four tables. Does not change or
-- drop any existing object. No policies are created: with RLS enabled and
-- forced and no client grants, the Data API cannot read or write these tables.
-- Only the server (service role / database owner) can.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.student_login_credentials (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.academy_children(id) on delete restrict,
  auth_user_id uuid not null unique references auth.users(id) on delete restrict,
  username text not null,
  username_normalized text not null unique,
  status text not null default 'pending' check (status in ('pending', 'active', 'suspended', 'revoked')),
  created_by uuid,
  created_at timestamptz not null default now(),
  activated_at timestamptz,
  updated_at timestamptz not null default now(),
  constraint student_username_format check (username_normalized ~ '^[a-z0-9][a-z0-9._-]{3,23}$'),
  constraint student_username_is_normalized check (username_normalized = lower(username))
);
create unique index if not exists student_login_one_per_child
  on private.student_login_credentials (child_id) where status in ('pending', 'active', 'suspended');

create table if not exists private.student_account_invitations (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.academy_children(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  constraint invitation_expiry_after_creation check (expires_at > created_at)
);

create table if not exists private.account_audit_log (
  id bigint generated always as identity primary key,
  occurred_at timestamptz not null default now(),
  actor_id uuid,
  action text not null,
  child_id uuid,
  detail jsonb not null default '{}'::jsonb
);

alter table private.student_login_credentials enable row level security;
alter table private.student_account_invitations enable row level security;
alter table private.account_audit_log enable row level security;
alter table private.student_login_credentials force row level security;
alter table private.student_account_invitations force row level security;
alter table private.account_audit_log force row level security;

revoke all on all tables in schema private from public, anon, authenticated;

-- Server-only helpers. Callable by service_role only, never by anon or
-- authenticated. They are the only way the server touches the private schema.
create or replace function public.academy_resolve_student_login(p_username text)
returns table (auth_user_id uuid, status text)
language sql stable security definer set search_path = pg_catalog
as $$
  select c.auth_user_id, c.status from private.student_login_credentials c
  where c.username_normalized = lower(p_username)
$$;

create or replace function public.academy_peek_student_invitation(p_token_hash text)
returns table (auth_user_id uuid)
language sql stable security definer set search_path = pg_catalog
as $$
  select c.auth_user_id
  from private.student_account_invitations i
  join private.student_login_credentials c on c.child_id = i.child_id and c.status = 'pending'
  where i.token_hash = p_token_hash and i.used_at is null and i.expires_at > now()
$$;

create or replace function public.academy_complete_student_activation(p_token_hash text)
returns boolean
language plpgsql security definer set search_path = pg_catalog
as $$
declare v_child uuid;
begin
  update private.student_account_invitations
     set used_at = now()
   where token_hash = p_token_hash and used_at is null and expires_at > now()
  returning child_id into v_child;
  if v_child is null then return false; end if;
  update private.student_login_credentials
     set status = 'active', activated_at = now(), updated_at = now()
   where child_id = v_child and status = 'pending';
  insert into private.account_audit_log (action, child_id) values ('student_activated', v_child);
  return true;
end;
$$;

revoke all on function public.academy_resolve_student_login(text) from public, anon, authenticated;
revoke all on function public.academy_peek_student_invitation(text) from public, anon, authenticated;
revoke all on function public.academy_complete_student_activation(text) from public, anon, authenticated;
grant execute on function public.academy_resolve_student_login(text) to service_role;
grant execute on function public.academy_peek_student_invitation(text) to service_role;
grant execute on function public.academy_complete_student_activation(text) to service_role;

-- Invitation creation. Called only by the server with the service role, after
-- it has checked that the caller is the child's guardian or an academy admin.
-- Creating the login and its first invitation is one statement, so a failure
-- leaves neither behind.

create or replace function public.academy_student_login_for_child(p_child_id uuid)
returns table (auth_user_id uuid, username text, status text)
language sql stable security definer set search_path = pg_catalog
as $$
  select c.auth_user_id, c.username, c.status
  from private.student_login_credentials c
  where c.child_id = p_child_id and c.status <> 'revoked'
$$;

create or replace function public.academy_create_student_login(
  p_child_id uuid,
  p_auth_user_id uuid,
  p_username text,
  p_token_hash text,
  p_expires_at timestamptz,
  p_created_by uuid
) returns uuid
language plpgsql security definer set search_path = pg_catalog
as $$
declare v_invitation uuid;
begin
  if p_expires_at <= now() then raise exception 'invitation_expiry_invalid'; end if;

  insert into private.student_login_credentials (child_id, auth_user_id, username, username_normalized, status, created_by)
  values (p_child_id, p_auth_user_id, p_username, lower(p_username), 'pending', p_created_by);

  -- One live invitation per child: an older unused link stops working here.
  delete from private.student_account_invitations where child_id = p_child_id and used_at is null;

  insert into private.student_account_invitations (child_id, token_hash, expires_at, created_by)
  values (p_child_id, p_token_hash, p_expires_at, p_created_by)
  returning id into v_invitation;

  insert into private.account_audit_log (actor_id, action, child_id, detail)
  values (p_created_by, 'student_login_created', p_child_id, jsonb_build_object('username', lower(p_username)));

  return v_invitation;
end;
$$;

create or replace function public.academy_create_student_invitation(
  p_child_id uuid,
  p_token_hash text,
  p_expires_at timestamptz,
  p_created_by uuid
) returns uuid
language plpgsql security definer set search_path = pg_catalog
as $$
declare v_invitation uuid;
declare v_status text;
begin
  select status into v_status from private.student_login_credentials
   where child_id = p_child_id and status <> 'revoked';
  if v_status is distinct from 'pending' then raise exception 'student_login_not_pending'; end if;
  if p_expires_at <= now() then raise exception 'invitation_expiry_invalid'; end if;

  delete from private.student_account_invitations where child_id = p_child_id and used_at is null;

  insert into private.student_account_invitations (child_id, token_hash, expires_at, created_by)
  values (p_child_id, p_token_hash, p_expires_at, p_created_by)
  returning id into v_invitation;

  insert into private.account_audit_log (actor_id, action, child_id, detail)
  values (p_created_by, 'student_invitation_reissued', p_child_id, '{}'::jsonb);

  return v_invitation;
end;
$$;

revoke all on function public.academy_student_login_for_child(uuid) from public, anon, authenticated;
revoke all on function public.academy_create_student_login(uuid, uuid, text, text, timestamptz, uuid) from public, anon, authenticated;
revoke all on function public.academy_create_student_invitation(uuid, text, timestamptz, uuid) from public, anon, authenticated;
grant execute on function public.academy_student_login_for_child(uuid) to service_role;
grant execute on function public.academy_create_student_login(uuid, uuid, text, text, timestamptz, uuid) to service_role;
grant execute on function public.academy_create_student_invitation(uuid, text, timestamptz, uuid) to service_role;

-- Password recovery and status changes. A reset link is created by the child's
-- guardian or an academy admin; the student sets the new password through
-- Supabase Auth. Status changes are recorded here and the Auth user is banned
-- or unbanned by the server so refresh tokens stop working.

create table if not exists private.student_password_resets (
  id uuid primary key default gen_random_uuid(),
  child_id uuid not null references public.academy_children(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_by uuid not null,
  created_at timestamptz not null default now(),
  constraint reset_expiry_after_creation check (expires_at > created_at)
);

alter table private.student_password_resets enable row level security;
alter table private.student_password_resets force row level security;
revoke all on private.student_password_resets from public, anon, authenticated;

create or replace function public.academy_create_student_reset(
  p_child_id uuid,
  p_token_hash text,
  p_expires_at timestamptz,
  p_created_by uuid
) returns uuid
language plpgsql security definer set search_path = pg_catalog
as $$
declare v_reset uuid;
declare v_status text;
begin
  select status into v_status from private.student_login_credentials
   where child_id = p_child_id and status <> 'revoked';
  if v_status is distinct from 'active' then raise exception 'student_login_not_active'; end if;
  if p_expires_at <= now() then raise exception 'reset_expiry_invalid'; end if;

  delete from private.student_password_resets where child_id = p_child_id and used_at is null;

  insert into private.student_password_resets (child_id, token_hash, expires_at, created_by)
  values (p_child_id, p_token_hash, p_expires_at, p_created_by)
  returning id into v_reset;

  insert into private.account_audit_log (actor_id, action, child_id)
  values (p_created_by, 'student_password_reset_created', p_child_id);

  return v_reset;
end;
$$;

create or replace function public.academy_peek_student_reset(p_token_hash text)
returns table (auth_user_id uuid)
language sql stable security definer set search_path = pg_catalog
as $$
  select c.auth_user_id
  from private.student_password_resets r
  join private.student_login_credentials c on c.child_id = r.child_id and c.status = 'active'
  where r.token_hash = p_token_hash and r.used_at is null and r.expires_at > now()
$$;

create or replace function public.academy_complete_student_reset(p_token_hash text)
returns boolean
language plpgsql security definer set search_path = pg_catalog
as $$
declare v_child uuid;
begin
  update private.student_password_resets
     set used_at = now()
   where token_hash = p_token_hash and used_at is null and expires_at > now()
  returning child_id into v_child;
  if v_child is null then return false; end if;
  insert into private.account_audit_log (action, child_id) values ('student_password_reset_completed', v_child);
  return true;
end;
$$;

create or replace function public.academy_set_student_status(
  p_child_id uuid,
  p_status text,
  p_actor uuid
) returns boolean
language plpgsql security definer set search_path = pg_catalog
as $$
declare v_current text;
begin
  if p_status not in ('suspended', 'active') then raise exception 'unsupported_status'; end if;

  select status into v_current from private.student_login_credentials
   where child_id = p_child_id and status <> 'revoked';
  if v_current is null then return false; end if;
  if p_status = 'suspended' and v_current not in ('pending', 'active') then return false; end if;
  if p_status = 'active' and v_current <> 'suspended' then return false; end if;

  update private.student_login_credentials
     set status = p_status, updated_at = now()
   where child_id = p_child_id and status = v_current;

  insert into private.account_audit_log (actor_id, action, child_id, detail)
  values (p_actor, 'student_status_changed', p_child_id, jsonb_build_object('from', v_current, 'to', p_status));

  return true;
end;
$$;

revoke all on function public.academy_create_student_reset(uuid, text, timestamptz, uuid) from public, anon, authenticated;
revoke all on function public.academy_peek_student_reset(text) from public, anon, authenticated;
revoke all on function public.academy_complete_student_reset(text) from public, anon, authenticated;
revoke all on function public.academy_set_student_status(uuid, text, uuid) from public, anon, authenticated;
grant execute on function public.academy_create_student_reset(uuid, text, timestamptz, uuid) to service_role;
grant execute on function public.academy_peek_student_reset(text) to service_role;
grant execute on function public.academy_complete_student_reset(text) to service_role;
grant execute on function public.academy_set_student_status(uuid, text, uuid) to service_role;

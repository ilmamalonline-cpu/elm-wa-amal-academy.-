-- PROPOSED, NOT APPLIED ANYWHERE. Review first, then test on a separate
-- Supabase test project before any preview or production use.
-- Additive only: creates a private schema and three tables. Does not change
-- or drop any existing object. No policies are created: with RLS enabled and
-- no client grants, the Data API cannot read or write these tables. Only the
-- server (service role / database owner) can.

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

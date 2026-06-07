-- Paper auth/users foundation for Supabase.
-- Credentials stay in Supabase Auth (auth.users). Public tables only store
-- application profile, authorization state, screen grants and audit events.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'app_role' and typnamespace = 'public'::regnamespace) then
    create type public.app_role as enum ('developer', 'contributor', 'collaborator');
  end if;

  if not exists (select 1 from pg_type where typname = 'app_general_permission' and typnamespace = 'public'::regnamespace) then
    create type public.app_general_permission as enum ('admin', 'editor', 'viewer');
  end if;

  if not exists (select 1 from pg_type where typname = 'app_screen' and typnamespace = 'public'::regnamespace) then
    create type public.app_screen as enum ('systems', 'apis', 'integrations', 'sectors');
  end if;

  if not exists (select 1 from pg_type where typname = 'app_user_status' and typnamespace = 'public'::regnamespace) then
    create type public.app_user_status as enum ('active', 'pending', 'suspended');
  end if;

  if not exists (select 1 from pg_type where typname = 'app_auth_event_type' and typnamespace = 'public'::regnamespace) then
    create type public.app_auth_event_type as enum (
      'login_succeeded',
      'login_failed',
      'logout',
      'token_refreshed',
      'password_changed',
      'password_reset_requested',
      'user_created',
      'user_updated',
      'user_deleted'
    );
  end if;

  if not exists (select 1 from pg_type where typname = 'app_access_request_type' and typnamespace = 'public'::regnamespace) then
    create type public.app_access_request_type as enum ('signup', 'password_reset');
  end if;

  if not exists (select 1 from pg_type where typname = 'app_request_status' and typnamespace = 'public'::regnamespace) then
    create type public.app_request_status as enum ('pending', 'approved', 'rejected');
  end if;
end $$;

create or replace function public.app_general_permission_for_role(role public.app_role)
returns public.app_general_permission
language sql
immutable
set search_path = public, pg_temp
as $$
  select case role
    when 'developer'::public.app_role then 'admin'::public.app_general_permission
    when 'contributor'::public.app_role then 'editor'::public.app_general_permission
    else 'viewer'::public.app_general_permission
  end;
$$;

create table if not exists public.app_users (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  name text not null,
  role public.app_role not null default 'collaborator',
  general_permission public.app_general_permission
    generated always as (public.app_general_permission_for_role(role)) stored,
  status public.app_user_status not null default 'pending',
  must_change_password boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  last_login_at timestamptz,
  check (username = lower(username)),
  check (username ~ '^[a-z0-9][a-z0-9._-]{2,31}$'),
  check (char_length(name) between 2 and 120),
  check (name !~ '[[:cntrl:]]')
);

create table if not exists public.app_user_screen_permissions (
  user_id uuid not null references public.app_users(id) on delete cascade,
  screen public.app_screen not null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, screen)
);

create table if not exists public.app_access_requests (
  id uuid primary key default gen_random_uuid(),
  request_type public.app_access_request_type not null,
  username text not null,
  name text,
  status public.app_request_status not null default 'pending',
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  check (username = lower(username)),
  check (username ~ '^[a-z0-9][a-z0-9._-]{2,31}$'),
  check (name is null or (char_length(name) between 2 and 120 and name !~ '[[:cntrl:]]'))
);

create table if not exists public.app_auth_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  username text,
  event_type public.app_auth_event_type not null,
  ip_hash text,
  user_agent_hash text,
  created_at timestamptz not null default now(),
  check (username is null or username = lower(username)),
  check (username is null or username ~ '^[a-z0-9][a-z0-9._-]{2,31}$'),
  check (ip_hash is null or ip_hash ~ '^[a-f0-9]{64}$'),
  check (user_agent_hash is null or user_agent_hash ~ '^[a-f0-9]{64}$')
);

create index if not exists app_users_status_role_idx on public.app_users(status, role);
create index if not exists app_user_screen_permissions_screen_idx on public.app_user_screen_permissions(screen);
create index if not exists app_access_requests_status_idx on public.app_access_requests(status, created_at desc);
create index if not exists app_auth_events_user_created_idx on public.app_auth_events(user_id, created_at desc);
create index if not exists app_auth_events_username_created_idx on public.app_auth_events(username, created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists app_users_set_updated_at on public.app_users;
create trigger app_users_set_updated_at
before update on public.app_users
for each row execute function public.set_updated_at();

create or replace function public.current_app_role()
returns public.app_role
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select role
  from public.app_users
  where id = (select auth.uid())
    and status = 'active'
  limit 1;
$$;

create or replace function public.is_developer()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(public.current_app_role() = 'developer'::public.app_role, false);
$$;

create or replace function public.can_manage_users()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.is_developer();
$$;

create or replace function public.has_screen_access(screen_name public.app_screen)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select case
    when public.current_app_role() = 'developer'::public.app_role then true
    when (select auth.uid()) is null then false
    else exists (
      select 1
      from public.app_user_screen_permissions permissions
      join public.app_users users on users.id = permissions.user_id
      where permissions.user_id = (select auth.uid())
        and permissions.screen = screen_name
        and users.status = 'active'
    )
  end;
$$;

create or replace function public.can_edit_screen(screen_name public.app_screen)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select case
    when public.current_app_role() = 'developer'::public.app_role then true
    when public.current_app_role() = 'contributor'::public.app_role then public.has_screen_access(screen_name)
    else false
  end;
$$;

alter table public.app_users enable row level security;
alter table public.app_user_screen_permissions enable row level security;
alter table public.app_access_requests enable row level security;
alter table public.app_auth_events enable row level security;

drop policy if exists "app_users_select_self_or_developer" on public.app_users;
create policy "app_users_select_self_or_developer"
on public.app_users
for select
to authenticated
using (
  (select auth.uid()) = id
  or public.is_developer()
);

drop policy if exists "app_user_screen_permissions_select_self_or_developer" on public.app_user_screen_permissions;
create policy "app_user_screen_permissions_select_self_or_developer"
on public.app_user_screen_permissions
for select
to authenticated
using (
  (select auth.uid()) = user_id
  or public.is_developer()
);

drop policy if exists "app_access_requests_select_developer" on public.app_access_requests;
create policy "app_access_requests_select_developer"
on public.app_access_requests
for select
to authenticated
using (public.is_developer());

drop policy if exists "app_auth_events_select_developer" on public.app_auth_events;
create policy "app_auth_events_select_developer"
on public.app_auth_events
for select
to authenticated
using (public.is_developer());

revoke all on table public.app_users from anon, authenticated;
revoke all on table public.app_user_screen_permissions from anon, authenticated;
revoke all on table public.app_access_requests from anon, authenticated;
revoke all on table public.app_auth_events from anon, authenticated;

grant select on table public.app_users to authenticated;
grant select on table public.app_user_screen_permissions to authenticated;
grant select on table public.app_access_requests to authenticated;
grant select on table public.app_auth_events to authenticated;

grant all on table public.app_users to service_role;
grant all on table public.app_user_screen_permissions to service_role;
grant all on table public.app_access_requests to service_role;
grant all on table public.app_auth_events to service_role;

revoke all on function public.set_updated_at() from public;
revoke all on function public.current_app_role() from public;
revoke all on function public.is_developer() from public;
revoke all on function public.can_manage_users() from public;
revoke all on function public.has_screen_access(public.app_screen) from public;
revoke all on function public.can_edit_screen(public.app_screen) from public;

grant execute on function public.current_app_role() to authenticated;
grant execute on function public.is_developer() to authenticated;
grant execute on function public.can_manage_users() to authenticated;
grant execute on function public.has_screen_access(public.app_screen) to authenticated;
grant execute on function public.can_edit_screen(public.app_screen) to authenticated;

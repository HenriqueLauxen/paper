-- Paper integrations foundation for Supabase.
-- The browser must never use service_role. Direct table access is protected by
-- RLS; file writes are intentionally routed through the server API.

create extension if not exists pgcrypto with schema extensions;

do $$
begin
  if not exists (select 1 from pg_type where typname = 'integration_item_type' and typnamespace = 'public'::regnamespace) then
    create type public.integration_item_type as enum ('text', 'workflow', 'upload');
  end if;
end $$;

create table if not exists public.integrations (
  id uuid primary key default extensions.gen_random_uuid(),
  name text not null,
  icon text not null default 'Link2',
  created_by uuid not null references auth.users(id) on delete restrict,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  check (char_length(name) between 2 and 120),
  check (name !~ '[[:cntrl:]]'),
  check (icon ~ '^[A-Za-z][A-Za-z0-9]{0,63}$')
);

create table if not exists public.integration_folders (
  id uuid primary key default extensions.gen_random_uuid(),
  integration_id uuid not null references public.integrations(id) on delete cascade,
  name text not null,
  position integer not null default 0,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (char_length(name) between 1 and 120),
  check (name !~ '[[:cntrl:]]'),
  unique (integration_id, name)
);

create table if not exists public.integration_items (
  id uuid primary key default extensions.gen_random_uuid(),
  integration_id uuid not null references public.integrations(id) on delete cascade,
  folder_id uuid not null references public.integration_folders(id) on delete cascade,
  item_type public.integration_item_type not null,
  name text not null,
  content text,
  description text,
  storage_path text,
  mime_type text,
  size_bytes bigint,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (char_length(name) between 1 and 160),
  check (name !~ '[[:cntrl:]]'),
  check (content is null or (char_length(content) <= 100000 and content !~ '[\u0000]')),
  check (description is null or (char_length(description) <= 2000 and description !~ '[\u0000]')),
  check (mime_type is null or mime_type ~ '^[a-z0-9][a-z0-9.+-]*/[a-z0-9][a-z0-9.+-]*$'),
  check (size_bytes is null or (size_bytes > 0 and size_bytes <= 26214400)),
  check (storage_path is null or storage_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}/[^/]{1,180}$'),
  check (
    (item_type = 'text' and content is not null and description is null and storage_path is null and mime_type is null and size_bytes is null)
    or (item_type = 'workflow' and content is null and storage_path is null and mime_type is null and size_bytes is null)
    or (item_type = 'upload' and content is null and description is null and storage_path is not null and mime_type is not null and size_bytes is not null)
  )
);

create index if not exists integrations_created_at_idx on public.integrations(created_at desc);
create index if not exists integration_folders_integration_idx on public.integration_folders(integration_id, position, created_at);
create index if not exists integration_items_folder_idx on public.integration_items(folder_id, created_at desc);
create index if not exists integration_items_storage_path_idx on public.integration_items(storage_path) where storage_path is not null;

drop trigger if exists integrations_set_updated_at on public.integrations;
create trigger integrations_set_updated_at
before update on public.integrations
for each row execute function public.set_updated_at();

drop trigger if exists integration_folders_set_updated_at on public.integration_folders;
create trigger integration_folders_set_updated_at
before update on public.integration_folders
for each row execute function public.set_updated_at();

drop trigger if exists integration_items_set_updated_at on public.integration_items;
create trigger integration_items_set_updated_at
before update on public.integration_items
for each row execute function public.set_updated_at();

create or replace function public.integration_folder_matches_item()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if not exists (
    select 1
    from public.integration_folders folders
    where folders.id = new.folder_id
      and folders.integration_id = new.integration_id
  ) then
    raise exception 'folder does not belong to integration' using errcode = '23514';
  end if;

  return new;
end;
$$;

drop trigger if exists integration_items_folder_matches on public.integration_items;
create trigger integration_items_folder_matches
before insert or update of integration_id, folder_id on public.integration_items
for each row execute function public.integration_folder_matches_item();

alter table public.integrations enable row level security;
alter table public.integrations force row level security;
alter table public.integration_folders enable row level security;
alter table public.integration_folders force row level security;
alter table public.integration_items enable row level security;
alter table public.integration_items force row level security;

drop policy if exists "integrations_select" on public.integrations;
create policy "integrations_select"
on public.integrations
for select
to authenticated
using (archived_at is null and public.has_screen_access('integrations'));

drop policy if exists "integrations_insert" on public.integrations;
create policy "integrations_insert"
on public.integrations
for insert
to authenticated
with check (
  public.can_edit_screen('integrations')
  and created_by = (select auth.uid())
);

drop policy if exists "integrations_update" on public.integrations;
create policy "integrations_update"
on public.integrations
for update
to authenticated
using (archived_at is null and public.can_edit_screen('integrations'))
with check (public.can_edit_screen('integrations'));

drop policy if exists "integration_folders_select" on public.integration_folders;
create policy "integration_folders_select"
on public.integration_folders
for select
to authenticated
using (
  public.has_screen_access('integrations')
  and exists (
    select 1 from public.integrations integrations
    where integrations.id = integration_folders.integration_id
      and integrations.archived_at is null
  )
);

drop policy if exists "integration_folders_insert" on public.integration_folders;
create policy "integration_folders_insert"
on public.integration_folders
for insert
to authenticated
with check (
  public.can_edit_screen('integrations')
  and created_by = (select auth.uid())
);

drop policy if exists "integration_folders_update" on public.integration_folders;
create policy "integration_folders_update"
on public.integration_folders
for update
to authenticated
using (public.can_edit_screen('integrations'))
with check (public.can_edit_screen('integrations'));

drop policy if exists "integration_items_select" on public.integration_items;
create policy "integration_items_select"
on public.integration_items
for select
to authenticated
using (
  public.has_screen_access('integrations')
  and exists (
    select 1 from public.integrations integrations
    where integrations.id = integration_items.integration_id
      and integrations.archived_at is null
  )
);

drop policy if exists "integration_items_insert" on public.integration_items;
create policy "integration_items_insert"
on public.integration_items
for insert
to authenticated
with check (
  public.can_edit_screen('integrations')
  and created_by = (select auth.uid())
);

drop policy if exists "integration_items_update" on public.integration_items;
create policy "integration_items_update"
on public.integration_items
for update
to authenticated
using (public.can_edit_screen('integrations'))
with check (public.can_edit_screen('integrations'));

revoke all on table public.integrations from anon, authenticated;
revoke all on table public.integration_folders from anon, authenticated;
revoke all on table public.integration_items from anon, authenticated;

grant select, insert, update on table public.integrations to authenticated;
grant select, insert, update on table public.integration_folders to authenticated;
grant select, insert, update on table public.integration_items to authenticated;

grant all on table public.integrations to service_role;
grant all on table public.integration_folders to service_role;
grant all on table public.integration_items to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'integration-files',
  'integration-files',
  false,
  26214400,
  array[
    'application/json',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png',
    'image/webp',
    'text/csv',
    'text/markdown',
    'text/plain'
  ]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "integration_files_select" on storage.objects;
create policy "integration_files_select"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'integration-files'
  and public.has_screen_access('integrations')
  and exists (
    select 1
    from public.integration_items items
    join public.integrations integrations on integrations.id = items.integration_id
    where items.storage_path = storage.objects.name
      and items.item_type = 'upload'
      and integrations.archived_at is null
  )
);

drop policy if exists "integration_files_insert_direct_denied" on storage.objects;
create policy "integration_files_insert_direct_denied"
on storage.objects
for insert
to authenticated
with check (false);

drop policy if exists "integration_files_update_direct_denied" on storage.objects;
create policy "integration_files_update_direct_denied"
on storage.objects
for update
to authenticated
using (false)
with check (false);

drop policy if exists "integration_files_delete_direct_denied" on storage.objects;
create policy "integration_files_delete_direct_denied"
on storage.objects
for delete
to authenticated
using (false);

revoke all on function public.integration_folder_matches_item() from public;

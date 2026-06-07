create extension if not exists pgcrypto;

create table if not exists public.systems (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null,
  name text not null check (char_length(name) between 1 and 80),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  icon text not null check (icon in ('database', 'server', 'boxes', 'code')),
  logo_url text check (logo_url is null or logo_url ~ '^https?://'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, slug)
);

create table if not exists public.system_folders (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null,
  system_id uuid not null references public.systems(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (system_id, name)
);

create table if not exists public.system_files (
  id uuid primary key default gen_random_uuid(),
  owner_id text not null,
  system_id uuid not null references public.systems(id) on delete cascade,
  folder_id uuid references public.system_folders(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  mime_type text not null check (char_length(mime_type) between 1 and 160),
  size integer not null check (size > 0 and size <= 20971520),
  storage_path text not null unique,
  preview_path text,
  content text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (storage_path like owner_id || '/%'),
  check (preview_path is null or preview_path = storage_path)
);

create index if not exists systems_owner_idx on public.systems(owner_id, created_at);
create index if not exists system_folders_owner_system_idx on public.system_folders(owner_id, system_id, created_at);
create index if not exists system_files_owner_system_idx on public.system_files(owner_id, system_id, created_at desc);
create index if not exists system_files_owner_folder_idx on public.system_files(owner_id, folder_id, created_at desc);

alter table public.systems enable row level security;
alter table public.system_folders enable row level security;
alter table public.system_files enable row level security;

create policy "systems owner read" on public.systems
  for select using (owner_id = coalesce(auth.jwt() ->> 'sub', ''));
create policy "systems owner insert" on public.systems
  for insert with check (owner_id = coalesce(auth.jwt() ->> 'sub', ''));
create policy "systems owner update" on public.systems
  for update using (owner_id = coalesce(auth.jwt() ->> 'sub', '')) with check (owner_id = coalesce(auth.jwt() ->> 'sub', ''));
create policy "systems owner delete" on public.systems
  for delete using (owner_id = coalesce(auth.jwt() ->> 'sub', ''));

create policy "system folders owner read" on public.system_folders
  for select using (owner_id = coalesce(auth.jwt() ->> 'sub', ''));
create policy "system folders owner insert" on public.system_folders
  for insert with check (
    owner_id = coalesce(auth.jwt() ->> 'sub', '')
    and exists (select 1 from public.systems where systems.id = system_id and systems.owner_id = owner_id)
  );
create policy "system folders owner update" on public.system_folders
  for update using (owner_id = coalesce(auth.jwt() ->> 'sub', '')) with check (owner_id = coalesce(auth.jwt() ->> 'sub', ''));
create policy "system folders owner delete" on public.system_folders
  for delete using (owner_id = coalesce(auth.jwt() ->> 'sub', ''));

create policy "system files owner read" on public.system_files
  for select using (owner_id = coalesce(auth.jwt() ->> 'sub', ''));
create policy "system files owner insert" on public.system_files
  for insert with check (
    owner_id = coalesce(auth.jwt() ->> 'sub', '')
    and exists (select 1 from public.systems where systems.id = system_id and systems.owner_id = owner_id)
    and (folder_id is null or exists (select 1 from public.system_folders where system_folders.id = folder_id and system_folders.owner_id = owner_id and system_folders.system_id = system_id))
  );
create policy "system files owner delete" on public.system_files
  for delete using (owner_id = coalesce(auth.jwt() ->> 'sub', ''));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'system-files',
  'system-files',
  false,
  20971520,
  array[
    'application/octet-stream',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/avif',
    'image/bmp',
    'image/gif',
    'image/jpeg',
    'image/png',
    'image/vnd.microsoft.icon',
    'image/webp',
    'image/x-icon',
    'text/plain',
    'text/plain; charset=utf-8'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "system storage owner read" on storage.objects
  for select using (
    bucket_id = 'system-files'
    and (storage.foldername(name))[1] = coalesce(auth.jwt() ->> 'sub', '')
  );
create policy "system storage owner insert" on storage.objects
  for insert with check (
    bucket_id = 'system-files'
    and (storage.foldername(name))[1] = coalesce(auth.jwt() ->> 'sub', '')
  );
create policy "system storage owner delete" on storage.objects
  for delete using (
    bucket_id = 'system-files'
    and (storage.foldername(name))[1] = coalesce(auth.jwt() ->> 'sub', '')
  );

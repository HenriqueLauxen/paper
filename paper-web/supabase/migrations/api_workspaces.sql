create extension if not exists pgcrypto;
create extension if not exists supabase_vault cascade;

do $$ begin
  create type public.api_credential_type as enum ('BEARER', 'BASIC', 'API_KEY', 'OAUTH2', 'CUSTOM');
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.api_item_type as enum ('TEXT', 'REQUEST');
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.api_http_method as enum ('GET', 'POST', 'PUT', 'DELETE');
exception
  when duplicate_object then null;
end $$;

create table if not exists public.api_collections (
  id uuid primary key default gen_random_uuid(),
  owner_user_id text not null,
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.api_folders (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.api_collections(id) on delete cascade,
  owner_user_id text not null,
  name text not null check (char_length(name) between 1 and 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.api_credentials (
  id uuid primary key default gen_random_uuid(),
  owner_user_id text not null,
  name text not null check (char_length(name) between 1 and 120),
  type public.api_credential_type not null,
  vault_secret_id uuid not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.api_items (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.api_collections(id) on delete cascade,
  folder_id uuid references public.api_folders(id) on delete set null,
  owner_user_id text not null,
  type public.api_item_type not null,
  name text not null check (char_length(name) between 1 and 160),
  text_content text not null default '' check (char_length(text_content) <= 200000),
  method public.api_http_method,
  url text check (url is null or (char_length(url) <= 4000 and url ~* '^https?://')),
  body text not null default '' check (char_length(body) <= 500000),
  auth_credential_id uuid references public.api_credentials(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint api_items_text_shape check (
    (type = 'TEXT' and method is null and url is null) or
    (type = 'REQUEST' and method is not null and url is not null)
  )
);

create table if not exists public.api_request_headers (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.api_items(id) on delete cascade,
  owner_user_id text not null,
  key text not null check (key ~ '^[A-Za-z0-9!#$%&''*+.^_`|~-]{1,120}$'),
  value text not null check (char_length(value) <= 4000),
  created_at timestamptz not null default now()
);

create table if not exists public.api_storage_files (
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.api_collections(id) on delete cascade,
  item_id uuid references public.api_items(id) on delete cascade,
  owner_user_id text not null,
  bucket_id text not null default 'api-documents',
  object_path text not null,
  original_name text not null check (char_length(original_name) between 1 and 255),
  mime_type text not null check (char_length(mime_type) between 1 and 255),
  size_bytes bigint not null check (size_bytes between 0 and 52428800),
  created_at timestamptz not null default now(),
  unique (bucket_id, object_path)
);

create index if not exists api_collections_owner_idx on public.api_collections(owner_user_id, updated_at desc);
create index if not exists api_folders_collection_idx on public.api_folders(collection_id, owner_user_id);
create index if not exists api_credentials_owner_idx on public.api_credentials(owner_user_id, name);
create index if not exists api_items_collection_idx on public.api_items(collection_id, folder_id, owner_user_id);
create index if not exists api_request_headers_item_idx on public.api_request_headers(item_id, owner_user_id);
create index if not exists api_storage_files_owner_idx on public.api_storage_files(owner_user_id, collection_id);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists api_collections_set_updated_at on public.api_collections;
create trigger api_collections_set_updated_at before update on public.api_collections
for each row execute function public.set_updated_at();

drop trigger if exists api_folders_set_updated_at on public.api_folders;
create trigger api_folders_set_updated_at before update on public.api_folders
for each row execute function public.set_updated_at();

drop trigger if exists api_credentials_set_updated_at on public.api_credentials;
create trigger api_credentials_set_updated_at before update on public.api_credentials
for each row execute function public.set_updated_at();

drop trigger if exists api_items_set_updated_at on public.api_items;
create trigger api_items_set_updated_at before update on public.api_items
for each row execute function public.set_updated_at();

alter table public.api_collections enable row level security;
alter table public.api_folders enable row level security;
alter table public.api_credentials enable row level security;
alter table public.api_items enable row level security;
alter table public.api_request_headers enable row level security;
alter table public.api_storage_files enable row level security;

drop policy if exists "api_collections_owner_select" on public.api_collections;
create policy "api_collections_owner_select" on public.api_collections
for select to authenticated using (owner_user_id = (auth.jwt() ->> 'sub'));

drop policy if exists "api_collections_owner_insert" on public.api_collections;
create policy "api_collections_owner_insert" on public.api_collections
for insert to authenticated with check (owner_user_id = (auth.jwt() ->> 'sub'));

drop policy if exists "api_collections_owner_update" on public.api_collections;
create policy "api_collections_owner_update" on public.api_collections
for update to authenticated using (owner_user_id = (auth.jwt() ->> 'sub')) with check (owner_user_id = (auth.jwt() ->> 'sub'));

drop policy if exists "api_collections_owner_delete" on public.api_collections;
create policy "api_collections_owner_delete" on public.api_collections
for delete to authenticated using (owner_user_id = (auth.jwt() ->> 'sub'));

drop policy if exists "api_folders_owner_all" on public.api_folders;
create policy "api_folders_owner_all" on public.api_folders
for all to authenticated
using (owner_user_id = (auth.jwt() ->> 'sub'))
with check (owner_user_id = (auth.jwt() ->> 'sub'));

drop policy if exists "api_credentials_owner_all" on public.api_credentials;
create policy "api_credentials_owner_all" on public.api_credentials
for all to authenticated
using (owner_user_id = (auth.jwt() ->> 'sub'))
with check (owner_user_id = (auth.jwt() ->> 'sub'));

drop policy if exists "api_items_owner_all" on public.api_items;
create policy "api_items_owner_all" on public.api_items
for all to authenticated
using (owner_user_id = (auth.jwt() ->> 'sub'))
with check (owner_user_id = (auth.jwt() ->> 'sub'));

drop policy if exists "api_request_headers_owner_all" on public.api_request_headers;
create policy "api_request_headers_owner_all" on public.api_request_headers
for all to authenticated
using (owner_user_id = (auth.jwt() ->> 'sub'))
with check (owner_user_id = (auth.jwt() ->> 'sub'));

drop policy if exists "api_storage_files_owner_all" on public.api_storage_files;
create policy "api_storage_files_owner_all" on public.api_storage_files
for all to authenticated
using (owner_user_id = (auth.jwt() ->> 'sub'))
with check (owner_user_id = (auth.jwt() ->> 'sub'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'api-documents',
  'api-documents',
  false,
  52428800,
  array['text/plain', 'text/markdown', 'application/json', 'application/pdf', 'image/png', 'image/jpeg']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "api_storage_owner_select" on storage.objects;
create policy "api_storage_owner_select" on storage.objects
for select to authenticated
using (bucket_id = 'api-documents' and (storage.foldername(name))[1] = (auth.jwt() ->> 'sub'));

drop policy if exists "api_storage_owner_insert" on storage.objects;
create policy "api_storage_owner_insert" on storage.objects
for insert to authenticated
with check (bucket_id = 'api-documents' and (storage.foldername(name))[1] = (auth.jwt() ->> 'sub'));

drop policy if exists "api_storage_owner_update" on storage.objects;
create policy "api_storage_owner_update" on storage.objects
for update to authenticated
using (bucket_id = 'api-documents' and (storage.foldername(name))[1] = (auth.jwt() ->> 'sub'))
with check (bucket_id = 'api-documents' and (storage.foldername(name))[1] = (auth.jwt() ->> 'sub'));

drop policy if exists "api_storage_owner_delete" on storage.objects;
create policy "api_storage_owner_delete" on storage.objects
for delete to authenticated
using (bucket_id = 'api-documents' and (storage.foldername(name))[1] = (auth.jwt() ->> 'sub'));

create or replace function public.api_create_credential(
  p_owner_user_id text,
  p_name text,
  p_type public.api_credential_type,
  p_secret text
)
returns table (id uuid, name text, type public.api_credential_type)
language plpgsql
security definer
set search_path = public, vault
as $$
declare
  v_secret_id uuid;
  v_credential_id uuid;
begin
  if p_owner_user_id is null or char_length(p_owner_user_id) < 1 then
    raise exception 'owner_user_id invalido';
  end if;
  if p_name is null or char_length(p_name) < 1 or char_length(p_name) > 120 then
    raise exception 'nome invalido';
  end if;
  if p_secret is null or char_length(p_secret) < 1 or char_length(p_secret) > 8000 then
    raise exception 'segredo invalido';
  end if;

  insert into vault.secrets (name, secret, description)
  values ('api_credential_' || gen_random_uuid()::text, p_secret, 'Paper API credential')
  returning vault.secrets.id into v_secret_id;

  insert into public.api_credentials (owner_user_id, name, type, vault_secret_id)
  values (p_owner_user_id, p_name, p_type, v_secret_id)
  returning api_credentials.id into v_credential_id;

  return query
  select c.id, c.name, c.type
  from public.api_credentials c
  where c.id = v_credential_id;
end;
$$;

revoke all on function public.api_create_credential(text, text, public.api_credential_type, text) from public, anon, authenticated;
grant execute on function public.api_create_credential(text, text, public.api_credential_type, text) to service_role;

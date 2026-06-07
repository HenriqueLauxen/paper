create schema if not exists paper;

create table if not exists public.workflows (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  description text not null default '',
  tags text[] not null default '{}',
  status text not null default 'draft',
  snapshot jsonb not null default '{"edges":[],"nodes":[],"title":"Fluxo"}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workflows_title_length check (char_length(title) between 1 and 120),
  constraint workflows_description_length check (char_length(description) <= 600),
  constraint workflows_tags_length check (cardinality(tags) <= 12),
  constraint workflows_status_check check (status in ('draft', 'published', 'archived')),
  constraint workflows_snapshot_object_check check (jsonb_typeof(snapshot) = 'object')
);

create table if not exists public.workflow_files (
  id uuid primary key default gen_random_uuid(),
  workflow_id uuid not null references public.workflows(id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  storage_bucket text not null default 'workflow-files',
  storage_path text not null,
  original_name text not null,
  mime_type text not null default 'application/octet-stream',
  size_bytes bigint not null default 0,
  created_at timestamptz not null default now(),
  constraint workflow_files_name_length check (char_length(original_name) between 1 and 180),
  constraint workflow_files_size_check check (size_bytes >= 0 and size_bytes <= 52428800),
  constraint workflow_files_bucket_check check (storage_bucket = 'workflow-files'),
  constraint workflow_files_path_length check (char_length(storage_path) between 1 and 600),
  constraint workflow_files_path_unique unique (storage_bucket, storage_path)
);

create index if not exists workflows_owner_updated_idx on public.workflows(owner_id, updated_at desc);
create index if not exists workflow_files_workflow_idx on public.workflow_files(workflow_id, created_at desc);

grant usage on schema paper to authenticated;
grant select, insert, update, delete on public.workflows to authenticated;
grant select, insert, delete on public.workflow_files to authenticated;

create or replace function paper.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists workflows_touch_updated_at on public.workflows;
create trigger workflows_touch_updated_at
before update on public.workflows
for each row execute function paper.touch_updated_at();

create or replace function paper.can_access_workflow(workflow_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.workflows workflows
    where workflows.id = workflow_id
      and workflows.owner_id = auth.uid()
      and workflows.status <> 'archived'
  );
$$;

create or replace function paper.storage_workflow_id(object_name text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
declare
  first_folder text;
begin
  first_folder := split_part(object_name, '/', 1);

  if first_folder ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' then
    return first_folder::uuid;
  end if;

  return null;
end;
$$;

grant execute on function paper.can_access_workflow(uuid) to authenticated;
grant execute on function paper.storage_workflow_id(text) to authenticated;

alter table public.workflows enable row level security;
alter table public.workflow_files enable row level security;

drop policy if exists "Users can read own workflows" on public.workflows;
create policy "Users can read own workflows"
on public.workflows
for select
to authenticated
using (owner_id = auth.uid());

drop policy if exists "Users can create own workflows" on public.workflows;
create policy "Users can create own workflows"
on public.workflows
for insert
to authenticated
with check (owner_id = auth.uid());

drop policy if exists "Users can update own workflows" on public.workflows;
create policy "Users can update own workflows"
on public.workflows
for update
to authenticated
using (owner_id = auth.uid())
with check (owner_id = auth.uid());

drop policy if exists "Users can delete own workflows" on public.workflows;
create policy "Users can delete own workflows"
on public.workflows
for delete
to authenticated
using (owner_id = auth.uid());

drop policy if exists "Users can read own workflow files" on public.workflow_files;
create policy "Users can read own workflow files"
on public.workflow_files
for select
to authenticated
using (owner_id = auth.uid() and paper.can_access_workflow(workflow_id));

drop policy if exists "Users can register own workflow files" on public.workflow_files;
create policy "Users can register own workflow files"
on public.workflow_files
for insert
to authenticated
with check (owner_id = auth.uid() and paper.can_access_workflow(workflow_id));

drop policy if exists "Users can delete own workflow files" on public.workflow_files;
create policy "Users can delete own workflow files"
on public.workflow_files
for delete
to authenticated
using (owner_id = auth.uid() and paper.can_access_workflow(workflow_id));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'workflow-files',
  'workflow-files',
  false,
  52428800,
  array[
    'application/pdf',
    'application/json',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'image/jpeg',
    'image/png',
    'image/webp',
    'text/csv',
    'text/plain'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users can upload files for own workflows" on storage.objects;
create policy "Users can upload files for own workflows"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'workflow-files'
  and paper.storage_workflow_id(name) is not null
  and paper.can_access_workflow(paper.storage_workflow_id(name))
);

drop policy if exists "Users can read files from own workflows" on storage.objects;
create policy "Users can read files from own workflows"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'workflow-files'
  and paper.storage_workflow_id(name) is not null
  and paper.can_access_workflow(paper.storage_workflow_id(name))
);

drop policy if exists "Users can delete files from own workflows" on storage.objects;
create policy "Users can delete files from own workflows"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'workflow-files'
  and paper.storage_workflow_id(name) is not null
  and paper.can_access_workflow(paper.storage_workflow_id(name))
);

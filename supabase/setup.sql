-- Pebble V1: run once in your chosen Supabase project's SQL Editor.
-- This script only creates Pebble's own table, private bucket and named policies.
begin;
create table if not exists public.pebble_workspaces (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  revision bigint not null default 0 check (revision >= 0),
  updated_at timestamptz not null default now(),
  constraint pebble_workspace_size check (octet_length(data::text) <= 3000000)
);
alter table public.pebble_workspaces enable row level security;
revoke all on public.pebble_workspaces from public;
revoke all on public.pebble_workspaces from anon;
revoke all on public.pebble_workspaces from authenticated;
grant select, insert, update on public.pebble_workspaces to authenticated;
drop policy if exists "Pebble select own workspace" on public.pebble_workspaces;
create policy "Pebble select own workspace" on public.pebble_workspaces
  for select to authenticated using ((select auth.uid()) = owner_id);
drop policy if exists "Pebble insert own workspace" on public.pebble_workspaces;
create policy "Pebble insert own workspace" on public.pebble_workspaces
  for insert to authenticated with check ((select auth.uid()) = owner_id);
drop policy if exists "Pebble update own workspace" on public.pebble_workspaces;
create policy "Pebble update own workspace" on public.pebble_workspaces
  for update to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

do $$ begin
  if exists (select 1 from storage.buckets where id = 'pebble-files' and public = true) then
    raise exception 'An existing public bucket is named pebble-files. Do not reuse it. Choose a separate private bucket before proceeding.';
  end if;
end $$;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('pebble-files','pebble-files',false,10485760,array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','image/png','image/jpeg','image/webp'])
on conflict (id) do nothing;

drop policy if exists "Pebble read own files" on storage.objects;
create policy "Pebble read own files" on storage.objects for select to authenticated
  using (bucket_id = 'pebble-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Pebble upload own files" on storage.objects;
create policy "Pebble upload own files" on storage.objects for insert to authenticated
  with check (bucket_id = 'pebble-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "Pebble delete own files" on storage.objects;
create policy "Pebble delete own files" on storage.objects for delete to authenticated
  using (bucket_id = 'pebble-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
-- Restrictive guards also protect Pebble when a shared project already has broad
-- permissive storage policies for another app. Other buckets are unchanged.
drop policy if exists "Pebble storage isolation guard" on storage.objects;
create policy "Pebble storage isolation guard" on storage.objects as restrictive
  for all to anon, authenticated
  using (bucket_id <> 'pebble-files' or ((select auth.uid()) is not null and (storage.foldername(name))[1] = (select auth.uid())::text))
  with check (bucket_id <> 'pebble-files' or ((select auth.uid()) is not null and (storage.foldername(name))[1] = (select auth.uid())::text));
drop policy if exists "Pebble files are immutable" on storage.objects;
create policy "Pebble files are immutable" on storage.objects as restrictive
  for update to anon, authenticated
  using (bucket_id <> 'pebble-files') with check (bucket_id <> 'pebble-files');
-- Intentionally no UPDATE policy: uploads use fresh paths and never overwrite versions.
commit;

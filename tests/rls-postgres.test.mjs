import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
const db=new PGlite();
const A='11111111-1111-4111-8111-111111111111',B='22222222-2222-4222-8222-222222222222';
await db.exec(`
create role anon; create role authenticated;
create schema auth; create schema storage;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create function storage.foldername(name text) returns text[] language sql immutable as $$ select string_to_array(regexp_replace(name,'/[^/]+$',''),'/') $$;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid default gen_random_uuid() primary key,bucket_id text references storage.buckets(id),name text);
alter table storage.objects enable row level security;
grant usage on schema auth,storage,public to anon,authenticated;
grant select,insert,update,delete on storage.objects to anon,authenticated;
insert into auth.users values ('${A}'),('${B}');
`);
const sql=await readFile(new URL('../supabase/setup.sql',import.meta.url),'utf8');
await db.exec(sql);await db.exec(sql);
await db.exec(`
insert into storage.buckets(id,name,public) values ('other-app','other-app',false);
insert into storage.objects(bucket_id,name) values ('pebble-files','${A}/resume.pdf'),('pebble-files','${B}/resume.pdf'),('other-app','legacy.pdf');
create policy "Existing app intentionally broad fixture" on storage.objects for all to anon,authenticated using (true) with check (true);
`);
after(()=>db.close());
async function as(role,user,fn){await db.exec('set role '+role);await db.query("select set_config('request.jwt.claim.sub',$1,false)",[user||'']);try{return await fn();}finally{await db.exec('reset role');await db.exec("select set_config('request.jwt.claim.sub','',false)");}}
test('setup SQL executes on PostgreSQL, is repeatable and creates a private 10 MB bucket',async()=>{const result=await db.query("select public,file_size_limit from storage.buckets where id='pebble-files'");assert.equal(result.rows[0].public,false);assert.equal(Number(result.rows[0].file_size_limit),10485760);const table=await db.query("select relrowsecurity from pg_class where oid='public.pebble_workspaces'::regclass");assert.equal(table.rows[0].relrowsecurity,true);});
test('workspace RLS allows own data and blocks cross-owner insert and owner reassignment',async()=>{await as('authenticated',A,async()=>{await db.query("insert into public.pebble_workspaces(owner_id,data) values ($1,'{}')",[A]);assert.equal((await db.query('select * from public.pebble_workspaces')).rows.length,1);await assert.rejects(db.query("insert into public.pebble_workspaces(owner_id,data) values ($1,'{}')",[B]),/row-level security/);await assert.rejects(db.query('update public.pebble_workspaces set owner_id=$1',[B]),/row-level security/);});await as('authenticated',B,async()=>assert.equal((await db.query('select * from public.pebble_workspaces')).rows.length,0));await as('anon',null,async()=>assert.rejects(db.query('select * from public.pebble_workspaces'),/permission denied/));});
test('private-file ownership survives another app’s broad storage policy',async()=>{await as('authenticated',A,async()=>{const rows=await db.query("select name from storage.objects where bucket_id='pebble-files'");assert.deepEqual(rows.rows.map(r=>r.name),[A+'/resume.pdf']);await assert.rejects(db.query("insert into storage.objects(bucket_id,name) values ('pebble-files',$1)",[B+'/forged.pdf']),/row-level security/);});await as('anon',null,async()=>assert.equal((await db.query("select * from storage.objects where bucket_id='pebble-files'")).rows.length,0));});
test('existing permissive update policies cannot overwrite Pebble files; other buckets are unchanged',async()=>{await as('authenticated',A,async()=>{const updated=await db.query("update storage.objects set name=$1 where bucket_id='pebble-files' returning name",[A+'/overwritten.pdf']);assert.equal(updated.rows.length,0);const other=await db.query("select * from storage.objects where bucket_id='other-app'");assert.equal(other.rows.length,1);});});

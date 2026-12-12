-- Data-only, repeatable upgrade. Existing records, file references and RLS stay intact.
-- The table's owner-scoped JSONB document already supports the counter; no new
-- tables, buckets, privileges or authentication settings are needed.
begin;
update public.pebble_workspaces w
set data = w.data || jsonb_build_object(
  'applicationCounterVersion', 1,
  'dailyApplications', coalesce((
    select jsonb_object_agg(application_day, applications)
    from (
      select o->>'application_date' as application_day, count(*) as applications
      from jsonb_array_elements(w.data->'opportunities') o
      where nullif(o->>'application_date', '') is not null
      group by o->>'application_date'
    ) historical
  ), '{}'::jsonb),
  'counterRequests', '{}'::jsonb
), revision = w.revision + 1, updated_at = now()
where (w.data->>'applicationCounterVersion') is distinct from '1';
commit;

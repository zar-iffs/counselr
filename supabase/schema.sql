-- Run once in the Supabase SQL Editor. No service-role key is used by the app.
begin;
create table if not exists public.records (
 id text primary key,
 kind text not null check (kind in ('template','profile','topic','video','reference','favourite','deleted-template')),
 payload jsonb not null check(jsonb_typeof(payload)='object'),
 owner_id uuid generated always as ((payload->>'ownerId')::uuid) stored not null,
 created_at timestamptz not null default now(),
 check(payload->>'visibility' in ('private','shared'))
);
create index if not exists records_owner_kind on public.records(owner_id,kind);
alter table public.records enable row level security;
alter table public.records force row level security;
revoke all on table public.records from anon,authenticated;
grant select on table public.records to anon;
grant select,insert,update,delete on table public.records to authenticated;
create policy read_shared_or_own on public.records for select to anon,authenticated using ((payload->>'visibility'='shared' and kind='template') or owner_id=(select auth.uid()));
create policy insert_own on public.records for insert to authenticated with check (owner_id=(select auth.uid()) and (payload->>'visibility'='private' or (kind='template' and payload->>'visibility'='shared' and payload->>'source' ~ '^https://([a-z0-9-]+\.)*(moh\.gov\.my|ginasthma\.org|goldcopd\.org|cdc\.gov)(/|$)')));
create policy update_own on public.records for update to authenticated using(owner_id=(select auth.uid())) with check (owner_id=(select auth.uid()) and (payload->>'visibility'='private' or (kind='template' and payload->>'visibility'='shared' and payload->>'source' ~ '^https://([a-z0-9-]+\.)*(moh\.gov\.my|ginasthma\.org|goldcopd\.org|cdc\.gov)(/|$)')));
create policy delete_own_private on public.records for delete to authenticated using(owner_id=(select auth.uid()) and payload->>'visibility'='private');
commit;

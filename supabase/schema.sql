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
create policy read_shared_or_own on public.records for select to anon,authenticated using (
 owner_id=(select auth.uid()) or (kind in ('reference','video') and payload->>'visibility'='shared' and payload->'sourceClassification'->>'label'='kkm-derived')
);
create policy insert_own on public.records for insert to authenticated with check (
 owner_id=(select auth.uid()) and (payload->>'visibility'='private' or (kind in ('reference','video') and payload->>'visibility'='shared' and payload->'sourceClassification'->>'label'='kkm-derived'))
);
create policy update_own on public.records for update to authenticated using (owner_id=(select auth.uid())) with check (
 owner_id=(select auth.uid()) and (payload->>'visibility'='private' or (kind in ('reference','video') and payload->>'visibility'='shared' and payload->'sourceClassification'->>'label'='kkm-derived'))
);
create policy delete_own_private on public.records for delete to authenticated using(owner_id=(select auth.uid()) and payload->>'visibility'='private');
create or replace function public.save_template_with_reference(template_record jsonb,reference_record jsonb)
returns void language plpgsql security invoker set search_path='' as $$
begin
 if auth.uid() is null or template_record->>'ownerId' is distinct from auth.uid()::text or template_record->>'visibility' is distinct from 'private' or reference_record->>'ownerId' is distinct from auth.uid()::text or template_record->>'referenceId' is distinct from reference_record->>'id' then
  raise exception 'Invalid template ownership or reference';
 end if;
 if template_record->'sourceClassification'->>'label'='kkm-derived' and (reference_record->>'visibility' is distinct from 'shared' or reference_record->'sourceClassification'->>'label' is distinct from 'kkm-derived') then
  raise exception 'A KKM source reference is required';
 end if;
 if coalesce(reference_record->>'url','')='' and coalesce(reference_record->>'documentText','')='' then raise exception 'Add a URL or PDF source'; end if;
 insert into public.records(id,kind,payload) values(reference_record->>'id','reference',reference_record) on conflict(id) do nothing;
 if not exists(select 1 from public.records where id=reference_record->>'id' and kind='reference' and (owner_id=auth.uid() or (payload->>'visibility'='shared' and payload->'sourceClassification'->>'label'='kkm-derived'))) then raise exception 'Reference unavailable'; end if;
 insert into public.records(id,kind,payload) values(template_record->>'id','template',template_record);
end;
$$;
revoke execute on function public.save_template_with_reference(jsonb,jsonb) from public,anon;
grant execute on function public.save_template_with_reference(jsonb,jsonb) to authenticated;
commit;


-- Run in the Supabase SQL Editor. No service-role key is used by the app.
-- Safe to run again: it upgrades an existing install to the current rules without touching stored rows.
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

-- Record ids that encode an owner or a shared source cannot be claimed by anyone else:
-- 'shared-' ids belong only to validated shared rows, and favourite/deletion ids must name their owner.
create or replace function public.record_id_allowed(record_id text,owner uuid,visibility text)
returns boolean language sql immutable set search_path='' as $$
 select (record_id not like 'shared-%' or visibility='shared')
  and (record_id not like 'favourite:%' or record_id like 'favourite:'||owner::text||':%')
  and (record_id not like 'deleted-template:%' or record_id like 'deleted-template:'||owner::text||':%');
$$;

-- Every write path (the app, the RPC below, or direct REST calls with a user's session) passes through this trigger.
-- Shared rows are rebuilt from validated fields only, so a contributor cannot add claims such as "verified",
-- change the not-independently-verified wording, link a shared reference id to a different source, or store
-- oversized content that every guest would download.
create or replace function public.validate_record()
returns trigger language plpgsql set search_path='' as $$
declare
 p jsonb:=new.payload;
 source text;
 title text:=btrim(coalesce(p->>'title',''));
 topics jsonb;
begin
 if length(p::text)>300000 then raise exception 'Record is too large'; end if;
 if p->>'visibility' is distinct from 'shared' then return new; end if;
 if new.kind not in ('reference','video') then raise exception 'Only references and videos can be shared'; end if;
 if title='' or length(title)>180 then raise exception 'Shared items need a title of up to 180 characters'; end if;
 if new.kind='reference' then
  if p ? 'documentText' and jsonb_typeof(p->'documentText')<>'null' then
   if jsonb_typeof(p->'documentText')<>'string' or btrim(p->>'documentText')='' or length(p->>'documentText')>150000 then raise exception 'Shared PDF text must be 1 to 150,000 characters'; end if;
   source:=p->>'documentText';
  else
   source:=coalesce(p->>'url','');
  end if;
  if coalesce(p->>'url','')<>'' and (length(p->>'url')>2048 or p->>'url' !~ '^https://[a-z0-9.-]+\.[a-z0-9-]{2,}/[^[:space:]]*$') then raise exception 'Shared references need a public HTTPS URL'; end if;
  if source='' then raise exception 'Shared references need a URL or PDF text'; end if;
  if new.id is distinct from 'shared-reference-'||encode(sha256(convert_to(source,'UTF8')),'hex') then raise exception 'Shared reference id does not match its source'; end if;
  select coalesce(jsonb_agg(left(btrim(t),80)),'[]'::jsonb) into topics from (select t from jsonb_array_elements_text(case when jsonb_typeof(p->'topics')='array' then p->'topics' else '[]'::jsonb end) t limit 3) s where btrim(t)<>'';
  new.payload:=jsonb_strip_nulls(jsonb_build_object(
   'id',new.id,'title',title,'ownerId',p->>'ownerId','visibility','shared',
   'url',coalesce(p->>'url',''),'publisher','KKM','edition','Community-contributed KKM source',
   'topics',topics,'coverage','KKM-derived source declared by a contributor. Not independently verified.',
   'points','[]'::jsonb,'status','Contributor-declared · shared','checked','',
   'fileName',case when p->>'fileName' is null then null else left(p->>'fileName',180) end,
   'documentText',case when jsonb_typeof(p->'documentText')='string' then p->>'documentText' end,
   'sourceClassification',jsonb_build_object('label','kkm-derived','method','user-declared','reason','Selected by the contributor; not independently verified.')));
 else
  if new.id !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then raise exception 'Shared video id must be a UUID'; end if;
  if coalesce(p->>'playlistId','')<>'' then
   if p->>'playlistId' !~ '^[A-Za-z0-9_-]{10,100}$' or p->>'url' is distinct from 'https://www.youtube.com/playlist?list='||(p->>'playlistId') or coalesce(p->>'videoId','')<>'' then raise exception 'Invalid shared YouTube playlist'; end if;
  elsif coalesce(p->>'videoId','') !~ '^[A-Za-z0-9_-]{11}$' or p->>'url' is distinct from 'https://www.youtube.com/watch?v='||(p->>'videoId') then raise exception 'Invalid shared YouTube video';
  end if;
  new.payload:=jsonb_build_object(
   'id',new.id,'title',title,'ownerId',p->>'ownerId','visibility','shared',
   'url',p->>'url','videoId',coalesce(p->>'videoId',''),'playlistId',coalesce(p->>'playlistId',''),
   'category',left(coalesce(p->>'category','Other medicines'),80),'description',left(coalesce(p->>'description',''),1000),
   'sourceName','Community-contributed KKM video',
   'sourceClassification',jsonb_build_object('label','kkm-derived','method','user-declared','reason','Selected by the contributor; not independently verified.'),
   'type',case when coalesce(p->>'playlistId','')<>'' then 'playlist' else 'video' end);
 end if;
 return new;
end;
$$;
drop trigger if exists validate_record on public.records;
create trigger validate_record before insert or update on public.records for each row execute function public.validate_record();

drop policy if exists read_shared_or_own on public.records;
create policy read_shared_or_own on public.records for select to anon,authenticated using (
 owner_id=(select auth.uid()) or (kind in ('reference','video') and payload->>'visibility'='shared' and payload->'sourceClassification'->>'label'='kkm-derived')
);
drop policy if exists insert_own on public.records;
create policy insert_own on public.records for insert to authenticated with check (
 owner_id=(select auth.uid()) and public.record_id_allowed(id,owner_id,payload->>'visibility')
 and (payload->>'visibility'='private' or (kind in ('reference','video') and payload->>'visibility'='shared' and payload->'sourceClassification'->>'label'='kkm-derived'))
);
-- Shared contributions are published once and cannot be edited afterwards; private rows cannot be turned shared.
drop policy if exists update_own on public.records;
create policy update_own on public.records for update to authenticated using (owner_id=(select auth.uid()) and payload->>'visibility'='private') with check (
 owner_id=(select auth.uid()) and payload->>'visibility'='private' and public.record_id_allowed(id,owner_id,'private')
);
drop policy if exists delete_own_private on public.records;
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

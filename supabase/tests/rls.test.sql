-- Database rule tests for supabase/schema.sql. Run with scripts/test-database.sh against a throwaway Postgres.
\set ON_ERROR_STOP on
create schema if not exists test;
grant usage on schema test to anon,authenticated;
create or replace function test.act_as(who uuid) returns void language plpgsql as $$
begin
 perform set_config('request.jwt.claim.sub',coalesce(who::text,''),false);
 if who is null then set role anon; else set role authenticated; end if;
end $$;
create or replace function test.fails(statement text,expected text) returns void language plpgsql as $$
begin
 begin execute statement; exception when others then
  if sqlerrm !~* expected then raise exception 'Expected error matching "%" but got "%" for: %',expected,sqlerrm,statement; end if;
  return;
 end;
 raise exception 'Expected failure matching "%" but statement succeeded: %',expected,statement;
end $$;
create or replace function test.check(ok boolean,label text) returns void language plpgsql as $$
begin if ok is not true then raise exception 'FAILED: %',label; end if; raise notice 'ok - %',label; end $$;
grant execute on all functions in schema test to anon,authenticated;
delete from public.records;

-- Account A and B; the KKM URL id matches what server/library.ts computes with Web Crypto.
\set a '''11111111-1111-4111-8111-111111111111'''
\set b '''22222222-2222-4222-8222-222222222222'''
\set kkm_url '''https://www.moh.gov.my/index.php/file_manager/dl_item/Ubat%20%C3%BC.pdf'''
\set kkm_id '''shared-reference-664a834bd18545f30daab5fb002efa6316eea530379ff5fd69d8751d36541d85'''

select test.act_as(:a);
insert into public.records(id,kind,payload) values('aaaaaaaa-0000-4000-8000-000000000001','template',jsonb_build_object('id','aaaaaaaa-0000-4000-8000-000000000001','ownerId',:a,'visibility','private','title','Mine','text','Take after food.'));
select test.check(true,'owner can save a private template');

insert into public.records(id,kind,payload) values(:kkm_id,'reference',jsonb_build_object('id',:kkm_id,'title','KKM leaflet','ownerId',:a,'visibility','shared','url',:kkm_url,'topics',jsonb_build_array('Inhalers'),'coverage','Verified and approved by KKM','verified',true,'sourceClassification',jsonb_build_object('label','kkm-derived','method','user-declared')));
select test.check((select payload->>'coverage' from public.records where id=:kkm_id)='KKM-derived source declared by a contributor. Not independently verified.','shared reference keeps the not-independently-verified wording');
select test.check(not (select payload ? 'verified' from public.records where id=:kkm_id),'unknown fields are stripped from shared references');
select test.check((select payload->>'title' from public.records where id=:kkm_id)='KKM leaflet','shared reference keeps its title and source');

select test.fails($$insert into public.records(id,kind,payload) values('shared-reference-'||repeat('0',64),'reference','{"id":"x","title":"Fake","ownerId":"11111111-1111-4111-8111-111111111111","visibility":"shared","url":"https://www.moh.gov.my/a.pdf","sourceClassification":{"label":"kkm-derived"}}')$$,'does not match its source');
select test.check(true,'shared reference id must be the hash of its own source');
select test.fails($$insert into public.records(id,kind,payload) values('shared-reference-'||encode(sha256('http://www.moh.gov.my/a.pdf'),'hex'),'reference','{"title":"Plain HTTP","ownerId":"11111111-1111-4111-8111-111111111111","visibility":"shared","url":"http://www.moh.gov.my/a.pdf","sourceClassification":{"label":"kkm-derived"}}')$$,'public HTTPS URL');
select test.check(true,'shared references reject non-HTTPS links');
select test.fails(format($$insert into public.records(id,kind,payload) values(%L,'reference',jsonb_build_object('title','Huge','ownerId',%L,'visibility','shared','url','','documentText',repeat('x',150001),'sourceClassification',jsonb_build_object('label','kkm-derived')))$$,'shared-reference-'||encode(sha256(convert_to(repeat('x',150001),'UTF8')),'hex'),:a),'150,000|too large');
select test.check(true,'oversized shared PDF text is rejected');

update public.records set payload=payload||'{"title":"Swapped"}' where id=:kkm_id;
select test.check((select payload->>'title' from public.records where id=:kkm_id)='KKM leaflet','contributor cannot edit a published shared reference');
select test.fails($$update public.records set payload=payload||'{"visibility":"shared"}' where id='aaaaaaaa-0000-4000-8000-000000000001'$$,'row-level security|shared');
select test.check(true,'private records cannot be republished as shared');
delete from public.records where id=:kkm_id;
select test.check(exists(select 1 from public.records where id=:kkm_id),'contributor cannot delete a shared reference');

select test.fails($$insert into public.records(id,kind,payload) values('99999999-0000-4000-8000-000000000009','video','{"title":"Bad","ownerId":"11111111-1111-4111-8111-111111111111","visibility":"shared","url":"https://phish.example/watch?v=dQw4w9WgXcQ","videoId":"dQw4w9WgXcQ","sourceClassification":{"label":"kkm-derived"}}')$$,'Invalid shared YouTube video');
select test.check(true,'shared video link must be the canonical YouTube URL for its id');
insert into public.records(id,kind,payload) values('99999999-0000-4000-8000-000000000001','video','{"title":"Inhaler video","ownerId":"11111111-1111-4111-8111-111111111111","visibility":"shared","url":"https://www.youtube.com/watch?v=dQw4w9WgXcQ","videoId":"dQw4w9WgXcQ","playlistId":"","category":"Inhalers","sourceName":"Approved by KKM","sourceClassification":{"label":"kkm-derived"}}');
select test.check((select payload->>'sourceName' from public.records where id='99999999-0000-4000-8000-000000000001')='Community-contributed KKM video','shared video keeps the community-contributed label');
insert into public.records(id,kind,payload) values('99999999-0000-4000-8000-000000000002','video','{"title":"Playlist","ownerId":"11111111-1111-4111-8111-111111111111","visibility":"shared","url":"https://www.youtube.com/playlist?list=PL0123456789abc","videoId":"","playlistId":"PL0123456789abc","sourceClassification":{"label":"kkm-derived"}}');
select test.check((select payload->>'type' from public.records where id='99999999-0000-4000-8000-000000000002')='playlist','shared playlists are accepted');
select test.fails($$insert into public.records(id,kind,payload) values('aaaaaaaa-0000-4000-8000-000000000002','template','{"title":"Shared template","ownerId":"11111111-1111-4111-8111-111111111111","visibility":"shared","sourceClassification":{"label":"kkm-derived"}}')$$,'row-level security|Only references and videos');
select test.check(true,'templates cannot be shared');

reset role;
select test.act_as(:b);
select test.fails(format($$insert into public.records(id,kind,payload) values(%L,'reference','{"title":"Squat","ownerId":"22222222-2222-4222-8222-222222222222","visibility":"private","url":"https://www.moh.gov.my/next.pdf"}')$$,'shared-reference-'||encode(sha256('https://www.moh.gov.my/next.pdf'),'hex')),'row-level security');
select test.check(true,'a private row cannot claim a shared reference id');
select test.fails($$insert into public.records(id,kind,payload) values('favourite:11111111-1111-4111-8111-111111111111:kkm-1','favourite','{"ownerId":"22222222-2222-4222-8222-222222222222","visibility":"private","templateId":"kkm-1"}')$$,'row-level security');
select test.check(true,'favourite ids cannot be claimed for another account');
insert into public.records(id,kind,payload) values('favourite:22222222-2222-4222-8222-222222222222:kkm-1','favourite','{"ownerId":"22222222-2222-4222-8222-222222222222","visibility":"private","templateId":"kkm-1"}')
 on conflict(id) do update set id=excluded.id,kind=excluded.kind,payload=excluded.payload;
insert into public.records(id,kind,payload) values('favourite:22222222-2222-4222-8222-222222222222:kkm-1','favourite','{"ownerId":"22222222-2222-4222-8222-222222222222","visibility":"private","templateId":"kkm-1"}')
 on conflict(id) do update set id=excluded.id,kind=excluded.kind,payload=excluded.payload;
select test.check(true,'own favourites can be saved and re-saved (upsert)');
select test.check(not exists(select 1 from public.records where id='aaaaaaaa-0000-4000-8000-000000000001'),'another account cannot read private templates');
select test.check(exists(select 1 from public.records where id=:kkm_id),'signed-in users can read shared references');

select public.save_template_with_reference(
 jsonb_build_object('id','bbbbbbbb-0000-4000-8000-000000000001','ownerId',:b,'visibility','private','title','Linked','text','Use daily.','referenceId',:kkm_id,'sourceClassification',jsonb_build_object('label','kkm-derived')),
 jsonb_build_object('id',:kkm_id,'title','Different title','ownerId',:b,'visibility','shared','url',:kkm_url,'sourceClassification',jsonb_build_object('label','kkm-derived')));
select test.check(exists(select 1 from public.records where id='bbbbbbbb-0000-4000-8000-000000000001'),'a second contributor of the same KKM source links to the existing shared reference');
select test.check((select payload->>'title' from public.records where id=:kkm_id)='KKM leaflet','the first contribution of a source is kept');

reset role;
select test.act_as(null);
select test.check((select count(*) from public.records)=3,'guests see only the shared reference and videos');
reset role;
select test.check((select count(*) from public.records)=6,'all six expected rows were stored');

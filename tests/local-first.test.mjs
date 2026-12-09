import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as fav from '../lib/favourites.mjs';
import {requestMailto,requestMessage,requestEmail} from '../lib/request-link.mjs';
const items=JSON.parse(fs.readFileSync('lib/shared-seed.json'));
function memoryStorage(){const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)}}
test('favourites are kept in browser storage and survive a reload',()=>{
 const s=memoryStorage();assert.deepEqual(fav.readFavourites(s),[]);
 let ids=fav.toggleFavourite([],items[0].id);ids=fav.toggleFavourite(ids,items[1].id);fav.writeFavourites(s,ids);
 assert.deepEqual(fav.readFavourites(s),[items[0].id,items[1].id]);
 fav.writeFavourites(s,fav.toggleFavourite(ids,items[0].id));assert.deepEqual(fav.readFavourites(s),[items[1].id]);
 s.setItem(fav.favouritesKey,'not json');assert.deepEqual(fav.readFavourites(s),[]);
});
test('favourites export and import round-trip between devices, merging without duplicates',()=>{
 const file=JSON.stringify(fav.favouritesExport([items[2].id,'gone',items[3].id],items));
 const data=JSON.parse(file);assert.equal(data.app,'Counselr');assert.deepEqual(data.favourites.map(f=>f.id),[items[2].id,items[3].id]);
 const {ids,unmatched}=fav.parseFavouritesImport(file,items);assert.deepEqual(ids,[items[2].id,items[3].id]);assert.equal(unmatched,0);
 assert.deepEqual(fav.mergeFavourites([items[3].id,items[5].id],ids),[items[3].id,items[5].id,items[2].id]);
});
test('import also reads older full backups by title and rejects unrelated files',()=>{
 const old=JSON.stringify({version:3,favourites:[{title:items[4].title,text:'old'},{title:'Removed checklist',text:''}],templates:[]});
 assert.deepEqual(fav.parseFavouritesImport(old,items),{ids:[items[4].id],unmatched:1});
 assert.throws(()=>fav.parseFavouritesImport('hello',items),/not a Counselr favourites file/);
 assert.throws(()=>fav.parseFavouritesImport('{"a":1}',items),/not a Counselr favourites file/);
});
test('request links open the user\'s email app with a prefilled message and no patient details',()=>{
 const link=requestMailto({query:'Semaglutide pen'});
 assert(link.startsWith('mailto:'+requestEmail+'?subject='));assert(!link.includes('+'));
 assert.match(decodeURIComponent(link),/new checklist for Semaglutide pen/);
 const update=requestMessage({checklist:items[0]});assert.match(update.subject,new RegExp(items[0].title.replace(/[()]/g,'\\$&')));assert.match(update.body,/do not include patient details/);
});
test('the app no longer depends on accounts or a remote library',()=>{
 const pkg=JSON.parse(fs.readFileSync('package.json'));assert(!pkg.dependencies['@supabase/supabase-js']);
 for(const file of ['app/page.tsx','components/knowledge-base.tsx','components/video-library.tsx','src/main.tsx']){const s=fs.readFileSync(file,'utf8');assert(!/\/api\/|supabase|auth-client|signIn|Log in|Nothing sent/i.test(s),file)}
 assert(!fs.existsSync('functions'));
});
test('request wording matches the section: checklists, videos and references',async()=>{
 const {requestCopy}=await import('../lib/request-link.mjs');
 assert.equal(requestCopy.video.label,'Suggest a video');assert.equal(requestCopy.reference.label,'Suggest a reference');assert.equal(requestCopy.checklist.label,'Request a checklist');
 assert.match(requestMessage({kind:'video'}).subject,/video suggestion/);assert.match(requestMessage({kind:'reference'}).subject,/reference suggestion/);
 for(const f of ['components/video-library.tsx','components/knowledge-base.tsx'])assert(!fs.readFileSync(f,'utf8').includes('Request a checklist'),f);
});

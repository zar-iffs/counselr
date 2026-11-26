import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import {referenceTitle} from '../lib/reference-title.mjs';
import * as policy from '../lib/content-policy.mjs';
import * as classification from '../server/source-classification.mjs';
test('blank titles resolve from source metadata with safe fallbacks and user override',()=>{
 assert.equal(referenceTitle({title:'My guide',pageTitle:'Web title'}),'My guide');
 assert.equal(referenceTitle({pageTitle:'Medication &amp; counselling'}),'Medication & counselling');
 assert.equal(referenceTitle({fileName:'Smoking_cessation.pdf'}),'Smoking cessation');
 assert.equal(referenceTitle({url:'https://example.com/docs/inhaler-technique.pdf'}),'inhaler technique');
 assert.equal(referenceTitle({url:'https://example.com/'}),'example.com reference');
});
test('a PDF reference saves with automatic title/topic and account ownership; empty uploads are rejected',async()=>{
 const saved=[];
 const deps={'../lib/reference-title.mjs':{referenceTitle},'./import':{POST:async()=>Response.json({title:'Webpage title'})},'./platform':{identity:async()=>({userId:'owner-a'}),database:()=>({prepare:()=>({bind:(...args)=>({run:async()=>{saved.push(JSON.parse(args[2]))}})})})},'../lib/shared-seed.json':[],'../lib/core-videos.json':[],'../lib/video-source.mjs':{},'../lib/content-policy.mjs':policy,'./source-classification.mjs':classification};
 const code=ts.transpileModule(fs.readFileSync('server/library.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
 const exports={};new Function('exports','require',code)(exports,n=>{if(!(n in deps))throw Error(n);return deps[n]});
 const post=data=>exports.POST(new Request('https://test/api/library',{method:'POST',body:JSON.stringify({kind:'reference',data})}),{});
 assert.equal((await post({title:'',category:'',entryMethod:'upload',fileName:'Nicotine counselling.pdf',sourceText:'Nicotine replacement counselling.'})).status,200);
 assert.equal(saved[0].title,'Nicotine counselling');assert.equal(saved[0].topics[0],'Smoking cessation');assert.equal(saved[0].ownerId,'owner-a');assert.equal(saved[0].visibility,'private');
 assert.equal((await post({title:'',url:'https://example.com/guide'})).status,200);assert.equal(saved[1].title,'Webpage title');
 assert.equal((await post({title:'',entryMethod:'upload',fileName:'Empty.pdf',sourceText:''})).status,400);
});

function libraryHarness(){
 const saved=[],pairs=[];let signedIn=true;
 const deps={'../lib/reference-title.mjs':{referenceTitle},'./import':{POST:async()=>Response.json({title:'Public source title'})},'./platform':{identity:async()=>({userId:signedIn?'owner-a':'',email:'owner@example.com'}),database:()=>({prepare:()=>({bind:(...args)=>({run:async()=>saved.push({kind:args[1],data:JSON.parse(args[2])})})})}),saveTemplateWithReference:async(_env,_req,t,r)=>pairs.push({t,r})},'../lib/shared-seed.json':[],'../lib/core-videos.json':[],'../lib/video-source.mjs':videoTools,'../lib/content-policy.mjs':policy,'./source-classification.mjs':classification};
 const code=ts.transpileModule(fs.readFileSync('server/library.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;const exports={};new Function('exports','require',code)(exports,n=>{if(!(n in deps))throw Error(n);return deps[n]});
 return{saved,pairs,logout:()=>{signedIn=false},post:(kind,data)=>exports.POST(new Request('https://test',{method:'POST',body:JSON.stringify({kind,data})}),{})};
}
import * as videoTools from '../lib/video-source.mjs';
test('KKM templates require a source; only the source is shared in an atomic save',async()=>{
 const h=libraryHarness(),note='A private counselling note that must not be published.';
 assert.equal((await h.post('template',{title:'My note',text:note,sourceChoice:'kkm-derived'})).status,400);assert.equal(h.pairs.length,0);
 assert.equal((await h.post('template',{title:'My note',text:note,visibility:'shared',sourceChoice:'kkm-derived',referenceSource:{url:'https://example.com/kkm-guideline',sourceChoice:'other'}})).status,200);
 assert.equal(h.pairs.length,1);assert.equal(h.pairs[0].t.visibility,'private');assert.equal(h.pairs[0].r.visibility,'shared');assert.equal(h.pairs[0].t.referenceId,h.pairs[0].r.id);assert(!JSON.stringify(h.pairs[0].r).includes(note));
 assert.equal((await h.post('template',{title:'Personal',text:note,sourceChoice:'other',visibility:'shared'})).status,200);assert.equal(h.saved[0].data.visibility,'private');
});
test('explicitly contributed references/videos are shared; non-KKM entries stay private and guests cannot add',async()=>{
 const h=libraryHarness();
 for(const choice of ['kkm-derived','other']){
  assert.equal((await h.post('reference',{url:'https://example.com/guide',sourceChoice:choice})).status,200);
  assert.equal(h.saved.at(-1).data.visibility,choice==='kkm-derived'?'shared':'private');
  assert.equal((await h.post('video',{title:'Inhaler demo',url:'https://youtu.be/abcdefghijk',sourceChoice:choice})).status,200);
  assert.equal(h.saved.at(-1).data.visibility,choice==='kkm-derived'?'shared':'private');assert.equal(h.saved.at(-1).data.category,'Inhalers');
 }
 h.logout();assert.equal((await h.post('video',{title:'Test',url:'https://youtu.be/abcdefghijk'})).status,401);
});
test('video link validation rejects unsupported providers, malformed IDs and fake YouTube paths',()=>{
 for(const url of ['not a link','https://example.com/video','http://youtube.com/watch?v=abcdefghijk','https://youtube.com/watch?v=bad','https://youtube.com/@channel?list=PLabcdefghijk','https://youtube.com.evil.test/watch?v=abcdefghijk'])assert.throws(()=>videoTools.videoSource(url));
 assert.equal(videoTools.videoSource('https://youtu.be/abcdefghijk').videoId,'abcdefghijk');
 assert.equal(videoTools.videoSource('https://www.youtube.com/shorts/abcdefghijk').videoId,'abcdefghijk');
 assert.equal(videoTools.videoSource('https://youtube.com/watch?v=abcdefghijk&list=PLabcdefghijk').playlistId,'PLabcdefghijk');
});
import {listedReference,loadReferenceText} from '../lib/reference-text.mjs';
test('library list leaves out other people\'s shared document text and loads it on demand',async()=>{
 const shared={id:'shared-reference-1',ownerId:'a',visibility:'shared',title:'KKM leaflet',documentText:'x'.repeat(5000)};
 const listed=listedReference(shared,'');assert.equal(listed.documentText,undefined);assert.equal(listed.documentLength,5000);assert.equal(listed.ownerId,'a');
 assert.equal(listedReference(shared,'b').documentText,undefined);
 assert.equal(listedReference(shared,'a').documentText.length,5000,'owners keep their own text for backups');
 assert.equal(listedReference({id:'u',title:'URL only',url:'https://www.moh.gov.my/'},'').documentLength,undefined);
 const calls=[];const fetchFn=async url=>{calls.push(url);return{ok:true,json:async()=>({id:'shared-reference-1',documentText:'full text'})}};
 assert.equal((await loadReferenceText(fetchFn,listed)).documentText,'full text');assert.deepEqual(calls,['/api/library?reference=shared-reference-1']);
 assert.equal(await loadReferenceText(fetchFn,undefined),undefined);
 const own=await loadReferenceText(fetchFn,shared);assert.equal(own,shared);assert.equal(calls.length,1,'text already present is not fetched again');
 await assert.rejects(loadReferenceText(async()=>({ok:false,json:async()=>({error:'Reference not found.'})}),listed),/not found/);
});
test('guests receive shared references without their document text; owners keep their own',async()=>{
 const rows=[{kind:'reference',payload:JSON.stringify({id:'shared-reference-1',ownerId:'owner-a',visibility:'shared',title:'KKM leaflet',url:'',documentText:'y'.repeat(9000),sourceClassification:{label:'kkm-derived',method:'user-declared'}})}];
 const load=userId=>{const deps={'../lib/reference-title.mjs':{referenceTitle},'./import':{},'./platform':{identity:async()=>({userId,email:''}),database:()=>({prepare:()=>({all:async()=>({results:rows})})}),saveTemplateWithReference:async()=>{},requestClient:()=>null},'../lib/shared-seed.json':{default:[]},'../lib/core-videos.json':{default:[]},'../lib/video-source.mjs':videoTools,'../lib/content-policy.mjs':policy,'./source-classification.mjs':classification};
  const code=ts.transpileModule(fs.readFileSync('server/library.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;const exports={};new Function('exports','require',code)(exports,n=>{if(!(n in deps))throw Error(n);return deps[n]});return exports};
 const guest=await (await load('').GET(new Request('https://test/api/library'),{})).json();
 assert.equal(guest.references[0].documentText,undefined);assert.equal(guest.references[0].documentLength,9000);assert(JSON.stringify(guest).length<2000);
 const owner=await (await load('owner-a').GET(new Request('https://test/api/library'),{})).json();
 assert.equal(owner.references[0].documentText.length,9000);
 assert.equal((await load('').GET(new Request('https://test/api/library?reference=shared-reference-1'),{})).status,404,'no database configured means no text');
});

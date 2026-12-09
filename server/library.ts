import {referenceTitle} from '../lib/reference-title.mjs';
import {POST as importSource} from './import';
import {identity,database,saveTemplateWithReference,requestClient,type RuntimeEnv} from './platform';
import shared from '../lib/shared-seed.json';
const legacy:any[]=[];
const legacyRefs:any[]=[];
import coreVideos from '../lib/core-videos.json';
import {videoSource} from '../lib/video-source.mjs';
import {canRead,officialSource,publicRecord,canDeleteTemplate,topicFor,authorProfiles,normalizeCategory,listedReference} from '../lib/content-policy.mjs';
import {classifySource,manualClassification} from './source-classification.mjs';
export const dynamic='force-dynamic';
function readRecord(data:any){const r=publicRecord(data);if(r.category)r.category=normalizeCategory(r.category,r.title,r.text||r.description||'');if(r.topics)r.topics=r.topics.map((t:string)=>normalizeCategory(t,r.title,r.coverage||''));return r.sourceClassification&&r.sourceClassification.method!=='user-declared'?{...r,sourceClassification:classifySource('',r.source||r.url||'')}:r}
const json=(data:any,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie'}});
export async function GET(req:Request,bindings:RuntimeEnv){const env={...bindings,DB:database(bindings,req)};try{
 const referenceId=new URL(req.url).searchParams.get('reference');
 if(referenceId)return referenceText(req,bindings,referenceId);
 const {userId,legacyOwner,email}=await identity(req,env),rows=await env.DB!.prepare('SELECT kind,payload FROM records').all();
 const own=rows.results.map((r:any)=>({kind:r.kind,data:JSON.parse(r.payload)})).filter(r=>r.data.visibility==='shared'?['reference','video'].includes(r.kind)&&r.data.sourceClassification?.label==='kkm-derived':canRead(r.data,userId,legacyOwner));
 const rank:Record<string,number>={'Insulin New':0,'Inhaler Follow-Up':1,'Tuberculosis / Tb':2,'Insulin Follow-Up':3};
 const deleted=new Set(own.filter(r=>r.kind==='deleted-template').map(r=>r.data.templateId));
 const bundled=[...shared.map(t=>({...t,canDelete:false})),...(legacyOwner?legacy.filter(t=>!deleted.has(t.id)).map(t=>({...t,canDelete:true})):[])].sort((a,b)=>(rank[a.title]??10)-(rank[b.title]??10)||a.title.localeCompare(b.title));
 const templates:any[]=[...bundled,...own.filter(r=>r.kind==='template').map(r=>({...readRecord(r.data),canDelete:canDeleteTemplate(r.data,userId)}))];
 const references=templates.filter(t=>t.source&&!t.referenceId&&t.visibility!=='shared'&&t.author!=='KKM-derived library').map(t=>({id:'source-'+t.id,title:t.sourceName==='Manual entry'?t.title:t.sourceName+' · '+t.title,url:t.source,publisher:'Personal',sourceClassification:t.sourceClassification,edition:'Personal working source',topics:[t.category],coverage:'Added to your account. This working source has not been independently verified.',points:[],status:'Only you',checked:''}));
 return json({templates,favourites:own.filter(r=>r.kind==='favourite'&&r.data.ownerId===userId).map(r=>r.data.templateId),defaultProfile:'Guest',profiles:authorProfiles([...(legacyOwner?[{id:'builtin-pf-zariff',title:'PF Zariff'}]:[]),...own.filter(r=>r.kind==='profile'&&(!legacyOwner||r.data.title!=='PF Zariff')).map(r=>readRecord(r.data))]),topics:own.filter(r=>r.kind==='topic').map(r=>normalizeCategory(r.data.title)),videos:[...coreVideos,...own.filter(r=>r.kind==='video').map(r=>readRecord(r.data))],references:[...(legacyOwner?legacyRefs.map(r=>({...r,publisher:'Personal',status:'Only you'})):[]),...references.filter(r=>!legacy.some(t=>'source-'+t.id===r.id)),...own.filter(r=>r.kind==='reference').map(r=>readRecord(listedReference(r.data,userId)))],identityAvailable:!!userId,accountLabel:userId?(email||'Counselr account'):''});
 }catch{return json({error:'Library unavailable. Please retry.'},503)}}
// One reference's extracted text, read with the caller's own session so RLS decides what is visible.
async function referenceText(req:Request,bindings:RuntimeEnv,id:string){const client=requestClient(bindings,req);if(!client||id.length>200)return json({error:'Reference not found.'},404);const {data,error}=await client.from('records').select('payload').eq('id',id).eq('kind','reference').maybeSingle();if(error)return json({error:'Library unavailable. Please retry.'},503);const text=(data?.payload as any)?.documentText;return typeof text==='string'?json({id,documentText:text}):json({error:'Reference not found.'},404)}
async function referenceRecord(data:any,userId:string){
 const uploaded=data.entryMethod==='upload';
 if(uploaded&&(typeof data.sourceText!=='string'||!data.sourceText.trim()||data.sourceText.length>150000))throw Error('Choose a readable PDF with up to 150,000 characters of text.');
 let url='';if(data.url){let u;try{u=new URL(data.url)}catch{throw Error('Use a valid public HTTPS source URL.')}if(u.protocol!=='https:'||u.username||u.password||u.port)throw Error('Use a valid public HTTPS source URL.');if(u.href.length>2048)throw Error('Use a source URL of up to 2,048 characters.');url=u.href;}
 if(!url&&!uploaded)throw Error('Add a source URL or upload a PDF.');
 let pageTitle='';if(!String(data.title||'').trim()&&url&&!uploaded){try{const r=await importSource(new Request('https://counselr.local/api/import',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url})}));if(r.ok)pageTitle=(await r.json() as any).title||'';}catch{}}
 const title=referenceTitle({...data,url,pageTitle}),isKkm=data.sourceChoice==='kkm-derived';
 let id=crypto.randomUUID();if(isKkm){const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(uploaded?data.sourceText:url));id='shared-reference-'+Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');}
 return {id,title,ownerId:userId,visibility:isKkm?'shared':'private',url,publisher:isKkm?'KKM':'Personal',edition:isKkm?'Community-contributed KKM source':'Personal working source',topics:[topicFor(data.category,title,uploaded?data.sourceText:url)],coverage:isKkm?'KKM-derived source declared by a contributor. Not independently verified.':'Personal working source. Not independently verified.',points:[],status:isKkm?'Contributor-declared · shared':'Only you',checked:'',fileName:uploaded?String(data.fileName||'Uploaded PDF').slice(0,180):undefined,documentText:uploaded?data.sourceText:undefined,sourceClassification:data.sourceChoice?manualClassification(data.sourceChoice):classifySource('',url)};
}
export async function POST(req:Request,bindings:RuntimeEnv){const env={...bindings,DB:database(bindings,req)};try{
 const {userId,email}=await identity(req,env);if(!userId)return json({error:'Log in to add checklists, references or videos.'},401);
 const {kind,data}=await req.json() as any;
 if(!['template','profile','topic','video','reference'].includes(kind)||!data)return json({error:'Choose a valid item to add.'},400);
 let safe:any,reference:any;
 if(kind==='reference')safe=await referenceRecord(data,userId);
 else{
  if(kind==='video'){
   const parsed=videoSource(data.url);
   if(!String(data.title||'').trim()){const {POST:readVideo}=await import('./videos');const r=await readVideo(new Request('https://counselr.local/api/videos',{method:'POST',body:JSON.stringify({url:parsed.url})}));const j=await r.json() as any;if(!r.ok)throw Error(j.error);data.title=j.collection.title;}
  }
  if(typeof data.title!=='string'||!data.title.trim()||data.title.length>180)throw Error('Enter a title of up to 180 characters.');
  safe={id:crypto.randomUUID(),title:data.title.trim(),ownerId:userId,visibility:'private'};
  if(kind==='template'){
   if(typeof data.text!=='string'||!data.text.trim()||data.text.length>25000)throw Error('Checklist points are required (maximum 25,000 characters).');
   if(data.sourceChoice==='kkm-derived'&&!data.referenceSource)throw Error('KKM-derived checklists require a PDF or URL source. The reference will be shared; your checklist stays private.');
   if(data.referenceSource)reference=await referenceRecord({...data.referenceSource,sourceChoice:data.sourceChoice==='kkm-derived'?'kkm-derived':'other'},userId);
   safe={...safe,text:data.text,category:topicFor(data.category,data.title,data.text),author:email||'Counselr user',checklist:Array.isArray(data.checklist)?data.checklist.map(String).slice(0,40):[],source:reference?.url||String(data.source||''),sourceName:reference?.title||String(data.sourceName||'Personal source'),referenceId:reference?.id||String(data.referenceId||'').slice(0,180),personalised:!!data.personalised,status:'Personal checklist',original:String(data.original||'').slice(0,25000),checklistSource:String(data.checklistSource||''),checklistSources:Array.isArray(data.checklistSources)?data.checklistSources.map(String):[],page:data.page,checklistPage:data.checklistPage,sourceClassification:data.sourceChoice?manualClassification(data.sourceChoice):classifySource('',String(data.source||''))};
  }
  if(kind==='video'){
   const parsed=videoSource(data.url),isKkm=data.sourceChoice==='kkm-derived';
   safe={...safe,...parsed,category:topicFor(data.category,data.title),description:String(data.description||'').slice(0,1000),sourceName:isKkm?'Community-contributed KKM video':'Personal video source',sourceClassification:manualClassification(data.sourceChoice),visibility:isKkm?'shared':'private',type:parsed.playlistId?'playlist':'video'};
  }
 }
 if(kind==='topic'&&safe.title.length>80)throw Error('Topic names can have up to 80 characters.');
 if(reference)await saveTemplateWithReference(bindings,req,safe,reference);
 else await env.DB!.prepare(kind==='reference'&&safe.visibility==='shared'?'INSERT OR IGNORE INTO records(id,kind,payload) VALUES(?,?,?)':'INSERT INTO records(id,kind,payload) VALUES(?,?,?)').bind(safe.id,kind,JSON.stringify(safe)).run();
 if(kind==='template'&&safe.personalised){const fid='favourite:'+userId+':'+safe.id;await env.DB!.prepare('INSERT OR REPLACE INTO records(id,kind,payload) VALUES(?,?,?)').bind(fid,'favourite',JSON.stringify({ownerId:userId,visibility:'private',templateId:safe.id})).run();}
 return json(publicRecord(safe));
 }catch(e:any){return json({error:e.message||'Could not save. Check the details and retry.'},400)}}

export async function DELETE(req:Request,bindings:RuntimeEnv){const env={...bindings,DB:database(bindings,req)};try{
 const {userId,legacyOwner}=await identity(req,env);if(!userId)return json({error:'Sign in to delete personal checklists.'},401);
 const {id}=await req.json() as any;if(typeof id!=='string')return json({error:'Checklist ID required.'},400);
 if(shared.some(t=>t.id===id))return json({error:'KKM-derived checklists cannot be deleted.'},403);
 if(legacy.some(t=>t.id===id)){
  if(!legacyOwner)return json({error:'Personal checklist not found.'},404);
  const deletionId='deleted-template:'+userId+':'+id;
  await env.DB!.prepare('INSERT OR IGNORE INTO records(id,kind,payload) VALUES(?,?,?)').bind(deletionId,'deleted-template',JSON.stringify({ownerId:userId,visibility:'private',templateId:id})).run();
  return json({deleted:true});
 }
 const row=await env.DB!.prepare("SELECT payload FROM records WHERE id=? AND kind='template'").bind(id).first() as any;
 if(!row)return json({error:'Personal checklist not found.'},404);
 const record=JSON.parse(row.payload);if(!canDeleteTemplate(record,userId))return json({error:'Only your own private checklists can be deleted.'},403);
 await env.DB!.prepare("DELETE FROM records WHERE id=? AND kind='template' AND payload=?").bind(id,row.payload).run();return json({deleted:true});
 }catch{return json({error:'Could not delete checklist. Retry.'},400)}}

export async function PUT(req:Request,bindings:RuntimeEnv){const env={...bindings,DB:database(bindings,req)};try{
 const {userId,legacyOwner}=await identity(req,env);if(!userId)return json({error:'Sign in to save favourites.'},401);
 const {templateId,enabled}=await req.json() as any;if(typeof templateId!=='string'||typeof enabled!=='boolean')return json({error:'Valid checklist and favourite state required.'},400);
 let readable=shared.some(t=>t.id===templateId)||(legacyOwner&&legacy.some(t=>t.id===templateId));
 if(!readable){const row=await env.DB!.prepare("SELECT payload FROM records WHERE id=? AND kind='template'").bind(templateId).first() as any;readable=!!row&&canRead(JSON.parse(row.payload),userId,legacyOwner)}
 if(!readable)return json({error:'Checklist not found.'},404);
 const id='favourite:'+userId+':'+templateId;
 if(enabled)await env.DB!.prepare('INSERT OR REPLACE INTO records(id,kind,payload) VALUES(?,?,?)').bind(id,'favourite',JSON.stringify({ownerId:userId,visibility:'private',templateId})).run();
 else await env.DB!.prepare("DELETE FROM records WHERE id=? AND kind='favourite'").bind(id).run();
 const rows=await env.DB!.prepare("SELECT payload FROM records WHERE kind='favourite'").all();
 return json({favourites:rows.results.map((r:any)=>JSON.parse(r.payload)).filter(r=>r.ownerId===userId).map(r=>r.templateId)});
 }catch{return json({error:'Could not save favourite. Retry.'},400)}}

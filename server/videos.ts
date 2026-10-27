import {videoSource,playlistItems} from '../lib/video-source.mjs';
import {categoryFor} from '../lib/content-policy.mjs';
export async function POST(req:Request){try{
 const {url,title:givenTitle}=await req.json() as any;const parsed=videoSource(url);let title=String(givenTitle||''),items:any[]=[],notice='';
 if(parsed.playlistId){
  try{const r=await fetch(parsed.url,{signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error();const html=(await r.text()).slice(0,2500000);items=playlistItems(html);if(!title){const m=html.match(/<title>([^<]+)<\/title>/);title=m?.[1].replace(/ - YouTube$/,'').replace(/&amp;/g,'&')||''}if(!items.length)throw Error();notice=`${items.length} video entries read. YouTube may paginate longer playlists; the saved playlist still opens the full collection.`;}catch{notice='The playlist can be saved and played. YouTube did not provide its individual video titles, so review the category below.'}
 }else if(parsed.videoId){try{const r=await fetch('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent(parsed.url),{signal:AbortSignal.timeout(10000)});if(r.ok){const j=await r.json() as any;title=title||j.title}}catch{notice='Title unavailable. Add a descriptive title to help topic suggestions.'}}
 title=title|| (parsed.playlistId?'Counselling video playlist':'Counselling video');
 return Response.json({collection:{...parsed,title,category:categoryFor(title)},items,notice},{headers:{'Cache-Control':'no-store'}});
 }catch(e:any){return Response.json({error:e.message||'Could not read this video URL.'},{status:400})}}

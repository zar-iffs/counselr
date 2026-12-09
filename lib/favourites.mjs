// Favourites live only in this browser (localStorage). Export/Import moves them between devices as a small JSON file.
export const favouritesKey='cm-fav';
const maxEntries=1000;
export function readFavourites(storage){
 try{const v=JSON.parse(storage.getItem(favouritesKey)||'[]');return Array.isArray(v)?[...new Set(v.filter(id=>typeof id==='string'))]:[]}catch{return []}
}
export function writeFavourites(storage,ids){try{storage.setItem(favouritesKey,JSON.stringify(ids))}catch{}return ids}
export function toggleFavourite(ids,id){return ids.includes(id)?ids.filter(x=>x!==id):[...ids,id]}
export function favouritesExport(ids,items,now=new Date()){
 const byId=new Map(items.map(t=>[t.id,t]));
 return {app:'Counselr',type:'favourites',version:1,exportedAt:now.toISOString(),favourites:ids.filter(id=>byId.has(id)).map(id=>({id,title:byId.get(id).title}))};
}
// Accepts a Counselr favourites file, an older full library backup (favourites matched by title) or a plain list of ids.
export function parseFavouritesImport(text,items){
 let data;try{data=JSON.parse(text)}catch{throw Error('This file is not a Counselr favourites file.')}
 const entries=Array.isArray(data)?data:Array.isArray(data?.favourites)?data.favourites:null;
 if(!entries)throw Error('This file is not a Counselr favourites file.');
 if(entries.length>maxEntries)throw Error('This file has too many favourites.');
 const byId=new Map(items.map(t=>[t.id,t])),byTitle=new Map(items.map(t=>[t.title.trim().toLowerCase(),t]));
 const ids=[];let unmatched=0;
 for(const e of entries){
  const id=typeof e==='string'?e:typeof e?.id==='string'?e.id:'';
  const title=typeof e?.title==='string'?e.title.trim().toLowerCase():'';
  const match=byId.get(id)||byTitle.get(title);
  if(match){if(!ids.includes(match.id))ids.push(match.id)}else unmatched++;
 }
 return {ids,unmatched};
}
export function mergeFavourites(current,incoming){return [...current,...incoming.filter(id=>!current.includes(id))]}

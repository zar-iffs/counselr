// Template search for the counter: title matches first, then the pharmacist's own words (brands, abbreviations,
// Malay terms) from search-aliases.json, then topic, then body text with a short snippet saying why it matched.
// Each typed word must start a word somewhere, so "tb" does not match inside "qt-prolonging".
export const normalise=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const squash=s=>normalise(s).replace(/ /g,'');
const hasWord=(text,word)=>(' '+text).includes(' '+word);
export function aliasIndex(groups=[]){
 const byId=new Map();
 for(const g of groups)for(const id of g.ids)byId.set(id,[...(byId.get(id)||[]),...g.terms.map(normalise)]);
 return byId;
}
const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
export function snippet(text,word){
 const plain=String(text||'').replace(/\s+/g,' '),m=new RegExp('\\b'+escape(word),'i').exec(plain);
 if(!m)return '';
 const start=Math.max(0,m.index-35),end=Math.min(plain.length,m.index+word.length+45);
 return (start>0?'…':'')+plain.slice(start,end).trim()+(end<plain.length?'…':'');
}
export function searchTemplates(items,query,aliases=new Map()){
 const q=normalise(query);
 if(!q)return items.map(t=>({template:t,score:0,reason:null}));
 const words=q.split(' '),qs=squash(query),out=[];
 items.forEach((t,order)=>{
  const title=normalise(t.title),category=normalise(t.category),terms=aliases.get(t.id)||[];
  const bodyText=[t.text,...(t.checklist||[])].join(' '),body=normalise(bodyText);
  const squashedTitle=title.replace(/ /g,'');
  const inTitle=words.every(w=>hasWord(title,w));
  const term=terms.find(x=>x===q)||terms.find(x=>x.startsWith(q))||terms.find(x=>words.every(w=>hasWord(x,w)));
  const inTopic=words.every(w=>hasWord(title+' '+category,w));
  const inAny=words.every(w=>hasWord(title,w)||hasWord(category,w)||terms.some(x=>hasWord(x,w))||hasWord(body,w));
  const squashed=qs.length>=4&&squashedTitle.includes(qs);
  if(!inAny&&!squashed)return;
  let score=10,reason=null;
  if(title.startsWith(q))score=100;
  else if(hasWord(title,q)||squashed)score=85;
  else if(inTitle)score=75;
  else if(term){score=term===q?72:68;reason={kind:'alias',text:term}}
  else if(inTopic)score=40;
  else reason={kind:'body',text:snippet(bodyText,words.find(w=>!hasWord(title,w))||words[0])};
  out.push({template:t,score,reason,order});
 });
 return out.sort((a,b)=>b.score-a.score||a.order-b.order).map(({order,...r})=>r);
}

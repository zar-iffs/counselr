export function referenceTitle({title='',fileName='',sourceText='',url='',pageTitle=''}={}){
 const clean=s=>String(s).replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/\s+/g,' ').trim().slice(0,180);
 if(clean(title))return clean(title);
 if(clean(pageTitle))return clean(pageTitle);
 if(fileName)return clean(fileName.replace(/\.pdf$/i,'').replace(/[_-]+/g,' '))||'PDF reference';
 if(sourceText){const line=sourceText.split('\n').find(s=>s.trim()&&!/^\[PDF page \d+\]$/.test(s.trim()));if(line)return clean(line);}
 if(url){try{const u=new URL(url);const last=u.pathname.split('/').filter(Boolean).pop()||'';let decoded=last;try{decoded=decodeURIComponent(last)}catch{}const name=clean(decoded.replace(/\.(pdf|html?|aspx?)$/i,'').replace(/[_-]+/g,' '));return name&&name.length>3&&!/^\d+$/.test(name)?name:clean(u.hostname.replace(/^www\./,''))+' reference';}catch{}}
 return 'Personal reference';
}

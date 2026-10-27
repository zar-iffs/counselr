export const sourceLabels={'kkm-derived':'KKM-derived','other':'Non-KKM source','unknown':'Unclassified'};
export function manualClassification(choice){return {label:choice==='kkm-derived'?'kkm-derived':'other',method:'user-declared',reason:'Selected by the contributor; not independently verified.'}}
export function classifySource(_text,url){
 try{
 const u=new URL(url);
 if(u.protocol!=='https:'||u.username||u.password||u.port)return {label:'unknown',method:'source-link',reason:'Add a recognised public HTTPS source link to identify the publisher.'};
 const host=u.hostname.toLowerCase();
 if(host==='moh.gov.my'||host.endsWith('.moh.gov.my'))return {label:'kkm-derived',method:'source-link',reason:'Recognised Malaysian Ministry of Health source link; content has not been independently verified.'};
 if(['ginasthma.org','goldcopd.org','cdc.gov'].some(h=>host===h||host.endsWith('.'+h)))return {label:'other',method:'source-link',reason:'Recognised non-KKM publisher source link.'};
 return {label:'unknown',method:'source-link',reason:'Personal or unrecognised source; not independently verified.'};
 }catch{return {label:'unknown',method:'source-link',reason:'No recognised source link supplied. The document remains personal working material.'}}
}

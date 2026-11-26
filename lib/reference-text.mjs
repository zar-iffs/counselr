// The library list leaves out the extracted text of other people's shared references, so guests do not
// download every shared document on each visit. Callers that need the text fetch it here, one reference at a time.
export {listedReference} from './content-policy.mjs';
export async function loadReferenceText(fetchFn,ref){
 if(!ref||typeof ref.documentText==='string'||!ref.documentLength)return ref;
 const r=await fetchFn('/api/library?reference='+encodeURIComponent(ref.id)),j=await r.json();
 if(!r.ok||typeof j.documentText!=='string')throw Error(j.error||'Could not load the reference text. Retry.');
 return {...ref,documentText:j.documentText};
}

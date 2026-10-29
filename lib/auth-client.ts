import {createClient,type SupabaseClient} from '@supabase/supabase-js';
let authPromise:Promise<SupabaseClient|null>|undefined;
let recovery=false,recoveryError='';
export function getRecoveryState(){return {active:recovery,error:recoveryError}}
export function finishRecovery(){recovery=false;recoveryError='';try{sessionStorage.removeItem('counselr-recovery')}catch{}}
function recoveryEvent(){setTimeout(()=>window.dispatchEvent(new Event('counselr-recovery')),0)}
export function getAuth(){return authPromise??=globalThis.fetch('/api/config').then(async r=>{if(!r.ok)throw Error('Account setup is unavailable. Retry.');const c=await r.json();if(!c.url||!c.key)return null;
 try{recovery=sessionStorage.getItem('counselr-recovery')==='1'}catch{}
 const callback=new URLSearchParams(location.hash.slice(1));if(callback.has('error')||new URLSearchParams(location.search).has('error')){recoveryError='Invalid or expired authentication link';history.replaceState(null,'',location.pathname);recoveryEvent()}
 const hasCode=new URLSearchParams(location.search).has('code');
 const auth=createClient(c.url,c.key,{auth:{flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
 auth.auth.onAuthStateChange((event,session)=>{if(event==='PASSWORD_RECOVERY'){recovery=true;recoveryError='';try{sessionStorage.setItem('counselr-recovery','1')}catch{}recoveryEvent()}if(event==='SIGNED_OUT')finishRecovery();setTimeout(()=>window.dispatchEvent(Object.assign(new Event('counselr-auth'),{authEvent:event,accountId:session?.user?.email||''})),0)});
 // Observe PKCE failures so an expired link or a different browser never silently opens the library.
 if(hasCode)auth.auth.initialize().then(({error})=>{if(error){recoveryError='Authentication link could not be verified';recoveryEvent()}}).catch(()=>{recoveryError='Authentication link could not be verified';recoveryEvent()});
 return auth}).catch(e=>{authPromise=undefined;throw e})}
export async function apiFetch(input:RequestInfo|URL,init:RequestInit={}){const url=typeof input==='string'?input:input instanceof URL?input.href:input.url;if(!url.startsWith('/api/'))return globalThis.fetch(input,init);const client=await getAuth();const session=client?(await client.auth.getSession()).data.session:null;const headers=new Headers(init.headers);if(session)headers.set('Authorization','Bearer '+session.access_token);return globalThis.fetch(input,{...init,headers})}
export async function signOut(){const client=await getAuth();if(client){const {error}=await client.auth.signOut();if(error)throw error}window.dispatchEvent(new Event('counselr-auth'))}

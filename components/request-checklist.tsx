'use client';
import {useEffect,useRef,useState} from 'react';
import {MessageSquarePlus,Mail,Copy,X} from 'lucide-react';
import {requestEmail,requestMailto,requestText} from '../lib/request-link.mjs';
// Request a new checklist or report an update. Opens the user's email app with a prefilled message;
// Counselr itself sends nothing. Copy is offered for computers without an email app.
export default function RequestChecklist({checklist,query='',label,className='secondary request-button',notify}:{checklist?:{title:string;sourceName?:string};query?:string;label?:string;className?:string;notify?:(s:string)=>void}){
 const [open,setOpen]=useState(false);const panel=useRef<HTMLElement>(null);const trigger=useRef<HTMLButtonElement>(null);
 const update=!!checklist,text=label||(update?'Report an update':'Request a checklist');
 useEffect(()=>{if(!open)return;panel.current?.focus();const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.stopPropagation();close()}};document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key)},[open]);
 function close(){setOpen(false);trigger.current?.focus()}
 async function copy(){try{await navigator.clipboard.writeText(requestText({checklist,query}));notify?.('Request copied. Paste it into an email to '+requestEmail)}catch{notify?.('Clipboard unavailable. Email '+requestEmail)}}
 return <><button ref={trigger} type="button" className={className} onClick={()=>setOpen(true)} title={update?'Suggest a correction or a newer guideline for this checklist':'Ask for a checklist that is not in the library yet'}><MessageSquarePlus size={16}/>{text}</button>
 {open&&<div className="modal-backdrop" onClick={e=>{if(e.target===e.currentTarget)close()}}><section ref={panel} tabIndex={-1} className="modal request-modal" role="dialog" aria-modal="true" aria-labelledby="request-heading"><div className="modal-top"><span className="eyebrow">{update?'KEEP CHECKLISTS CURRENT':'GROW THE LIBRARY'}</span><button className="icon" onClick={close} aria-label="Close"><X/></button></div>
 <h2 id="request-heading">{update?`Report an update for ${checklist!.title}`:'Request a checklist'}</h2>
 <p>{update?'Spotted a change in guidance, a missing point or an error? Tell us what to change and which guideline it comes from.':'Missing a medicine, device or topic? Tell us what you need and, if you can, the guideline it should follow.'} Requests are reviewed by the Counselr maintainer, and new or updated checklists appear for everyone.</p>
 <p className="notice">This opens your own email app with a prefilled message. Nothing is sent until you press Send there. Please leave out patient details.</p>
 <div className="modal-actions request-actions"><a className="primary" href={requestMailto({checklist,query})} onClick={()=>setTimeout(close,300)}><Mail size={16}/>Open email</a><button type="button" className="secondary" onClick={copy}><Copy size={16}/>Copy request</button></div>
 <p className="muted">No email app? Copy the request and send it to <a href={'mailto:'+requestEmail}>{requestEmail}</a>.</p>
 </section></div>}</>
}

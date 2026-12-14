'use client';
import {useEffect,useState} from 'react';
import {ChevronUp} from 'lucide-react';
import {counsellingPoints,buildNote,readSelections,writeSelections,outcomeChoices,outcomeLabel,pointLabel,phisMaxLength,noteLengthStatus,readNoteBarMode,writeNoteBarMode} from '../lib/counselling-session.mjs';
export default function CounsellingSession({template,onCopy,onNextPatient}:{template:any;onCopy:(text:string)=>void;onNextPatient?:()=>void}){
 const model=counsellingPoints(template);
 const [checked,setChecked]=useState<string[]>(()=>readSelections(sessionStorage,template));
 // Ticks restored from earlier in this browser session may belong to a previous patient, so say so until the pharmacist acts on it.
 const [carried,setCarried]=useState<number>(()=>readSelections(sessionStorage,template).length);
 const [copied,setCopied]=useState(false);
 // Phones and portrait tablets: the outcome and Copy bar stays out of the way while revising. It appears as a slim bar once a point is ticked and opens into a sheet on tap.
 const [sheetOpen,setSheetOpen]=useState(false);
 const deviceStorage=()=>typeof localStorage==='undefined'?null:localStorage;
 const [barMode,setBarMode]=useState<string>(()=>readNoteBarMode(deviceStorage()));
 function chooseBarMode(mode:string){setBarMode(mode);writeNoteBarMode(deviceStorage(),mode);setSheetOpen(false)}
 const [outcome,setOutcome]=useState(''),[custom,setCustom]=useState(''),[details,setDetails]=useState(''),[edited,setEdited]=useState<string|null>(null);
 const actualOutcome=outcome==='Other'?custom:outcome;
 const note=edited??buildNote(model,checked,actualOutcome,details);
 function toggle(point:string){const next=checked.includes(point)?checked.filter(p=>p!==point):[...checked,point];setChecked(next);writeSelections(sessionStorage,template,next);setEdited(null)}
 function reset(){setChecked([]);writeSelections(sessionStorage,template,[]);setOutcome('');setCustom('');setDetails('');setEdited(null);setCarried(0);setSheetOpen(false)}
 function clearCarried(){setChecked([]);writeSelections(sessionStorage,template,[]);setEdited(null);setCarried(0);setSheetOpen(false)}
 function chooseOutcome(value:string){setOutcome(value);setEdited(null)}
 const lengthStatus=noteLengthStatus(note.length);
 const ready=checked.length>0&&!!actualOutcome.trim()&&!!note.trim()&&lengthStatus!=='over';
 const hint=!checked.length?'Tick the points you covered.':!actualOutcome.trim()?(outcome==='Other'?'Describe the outcome to copy.':'Choose an outcome to copy.'):lengthStatus==='over'?'Shorten the note before copying.':'Check the note matches what you covered, then copy.';
 function copyNote(){if(ready){onCopy(note);setCopied(true)}}
 function nextPatient(){clearCarried();setOutcome('');setCustom('');setDetails('');setCopied(false);onNextPatient?.()}
 // Desktop keys while the editor is open: 1–9 tick points, Ctrl/Cmd+Enter copies. Typing in a field is never intercepted except Ctrl/Cmd+Enter.
 useEffect(()=>{const onKey=(e:KeyboardEvent)=>{const el=e.target as HTMLElement,typing=/input|textarea|select/i.test(el?.tagName||'')||el?.isContentEditable;
  if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();copyNote();return}
  if(typing||e.ctrlKey||e.metaKey||e.altKey)return;const n=Number(e.key);if(n>=1&&n<=9&&model.points[n-1]){e.preventDefault();toggle(model.points[n-1])}};
  window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)});
 // Two-pane layout: fit the right panel (details, note, outcome and Copy) into the visible part of the screen so Copy is in view before and while scrolling.
 useEffect(()=>{let frame=0;const fit=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{const side=document.querySelector('.session-side') as HTMLElement|null;if(!side)return;const top=Math.max(14,side.getBoundingClientRect().top);side.style.setProperty('--side-max',Math.max(320,window.innerHeight-top-14)+'px')})};fit();window.addEventListener('scroll',fit,{passive:true});window.addEventListener('resize',fit);return()=>{cancelAnimationFrame(frame);window.removeEventListener('scroll',fit);window.removeEventListener('resize',fit)}},[]);
 const meter=Math.min(100,Math.round(note.length/phisMaxLength*100));
 return <div className="counselling-session">
  <div className="session-points">
  {carried>0&&<div className="carried-banner" role="alert"><span><b>{carried} {carried===1?'point is':'points are'} still ticked from earlier this session.</b> Check they apply to this patient.</span><span className="carried-actions"><button className="text-button" onClick={clearCarried}>Clear all</button><button className="text-button" onClick={()=>setCarried(0)}>Keep</button></span></div>}
  <p className="checklist-purpose compact">Tick the points you covered with this patient. Outcome and details reset each time you open a checklist.<span className="checklist-disclaimer">Quick-reference aid only, not the full KKM guideline checklist. The official guideline remains the authority.</span></p>
  <div className="session-progress"><span>{checked.length} / {model.points.length} points selected</span><button className="text-button" onClick={reset}>Reset selections</button></div>
  {model.points.map((point:string,i:number)=>{const p=pointLabel(point);return <label className="checklist counselling-point" key={point}><input type="checkbox" checked={checked.includes(point)} onChange={()=>toggle(point)}/>{i<9&&<kbd className="point-key" aria-hidden="true">{i+1}</kbd>}<span>{/urgent|warning|emergency|contraindicat/i.test(point)&&<small className="safety-point">Key safety point</small>}{p.label&&<b className="point-label">{p.label}: </b>}{p.rest}</span></label>})}
  <p className="key-hint">Keys: 1–{Math.min(9,model.points.length)} tick points · Ctrl+Enter copy · Esc back to list</p>
  </div>
  <div className="session-side">
  <div className="session-review">
  <label className="session-field">Individualised details (optional)<textarea aria-label="Individualised details" rows={3} value={details} onChange={e=>{setDetails(e.target.value);setEdited(null)}} placeholder="Relevant barriers, technique corrections, agreed actions or follow-up. Avoid patient identifiers."/></label>
  <div className="note-label">MyPhIS NOTE · REVIEW AND EDIT, THEN COPY</div>
  <p className="note-reminder">Only selected points are included. Editing the selections, outcome or details rebuilds this preview.</p>
  <textarea className="note" aria-label="Editable MyPhIS counselling note" value={note} onChange={e=>setEdited(e.target.value)} placeholder="Select the points covered to build your note."/>
  </div>
  {/* Outcome and Copy are one unit: the foot of the sticky right panel on wide screens, a bar pinned to the bottom of the screen on tablets.
      On phones and portrait tablets it is hidden until a point is ticked, then a slim bar that opens into a sheet (or always shown, by the pharmacist's choice). */}
  <div className={`session-actions ${barMode==='always'?'bar-always':'bar-after-tick'} ${checked.length?'has-ticks':'no-ticks'} ${sheetOpen?'sheet-open':'sheet-closed'}`}>
   <button type="button" className="session-bar-toggle" aria-expanded={sheetOpen} onClick={()=>setSheetOpen(!sheetOpen)}><span className="session-bar-label"><b>Note</b> · {checked.length} {checked.length===1?'point':'points'} ticked</span>{!sheetOpen&&<span className={ready?'session-bar-status ready':'session-bar-status'}>{ready?'Ready to copy':lengthStatus==='over'?'Note too long':'Outcome needed'}</span>}<ChevronUp className="session-bar-chevron" size={18} aria-hidden="true"/><span className="sr-only">{sheetOpen?'Hide note actions':'Show outcome and Copy'}</span></button>
   <div className={`session-outcome ${!outcome?'required-missing':'required-complete'}`}>
    <div className="session-step-head"><span id="outcome-heading">Counselling outcome <strong className="required-star">*</strong></span></div>
    <div className="outcome-choices" role="radiogroup" aria-label="Counselling outcome (required)">{outcomeChoices(template).map((s:string)=><button key={s} type="button" role="radio" aria-checked={outcome===s} title={s==='Other'?'Describe another outcome':s} className={outcome===s?'outcome-choice selected':'outcome-choice'} onClick={()=>chooseOutcome(s)}>{outcomeLabel(s)}</button>)}</div>
    {outcome==='Other'&&<label className="session-field other-outcome">Other outcome<input aria-label="Other counselling outcome" placeholder="Describe the outcome" value={custom} onChange={e=>{setCustom(e.target.value);setEdited(null)}}/></label>}
   </div>
   <div className="editor-foot"><span className={lengthStatus==='over'?'character-count over-limit':'character-count'} role="status">{note.length.toLocaleString()} / {phisMaxLength.toLocaleString()} characters</span>{edited!==null&&<button className="text-button" onClick={()=>setEdited(null)}>Undo note edits</button>}</div>
   <div className="note-meter" aria-hidden="true"><i className={lengthStatus} style={{width:meter+'%'}}/></div>
   <button className="primary copy-note" disabled={!ready} onClick={copyNote}>Copy reviewed note</button>
   <p className={ready?'session-hint':'session-hint waiting'}>{hint}</p>
   {copied&&onNextPatient&&<button className="text-button next-patient" onClick={nextPatient}>Start next patient: clear ticks and search</button>}
   <div className="note-bar-setting" role="group" aria-label="Note bar"><span>Note bar</span>{[['after-tick','Show after first tick'],['always','Always show']].map(([mode,label])=><button key={mode} type="button" className={barMode===mode?'note-bar-option selected':'note-bar-option'} aria-pressed={barMode===mode} onClick={()=>chooseBarMode(mode)}>{label}</button>)}</div>
  </div>
  </div>
 </div>
}

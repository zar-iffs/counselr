'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {ArrowUpRight,BookOpen,Lightbulb,Pause,Play,RefreshCw,ChevronLeft,ChevronDown} from 'lucide-react';
import knowledge from '../lib/knowledge.json';
import curated from '../lib/tips.json';
import seed from '../lib/shared-seed.json';
import {drawTips} from '../lib/tips-engine.mjs';
type Tip={id:string;title:string;text:string;topics:string[];kind:string;url:string;ref:string;extraUrls?:string[]};
const plain=(s:string)=>s.replace(/\*\*/g,'');
const pool:Tip[]=[...curated.map(t=>{const r=knowledge.find(r=>r.id===t.reference)!;return {...t,url:r.url,ref:r.title+' · '+r.edition}}),...seed.filter(t=>t.author==='KKM-derived library').flatMap(t=>{
 const priority=(s:string)=>/urgent|warning|critical|overdose|hypoglycaemia/i.test(s)?3:/common effects|main.*effects|side effect|adverse/i.test(s)?2:/technique|administration|storage|monitor|needle|prime|inhal|bleed|rash/i.test(s)?1:0;
 const points=t.checklist.map((s,i)=>({s,i})).filter(p=>priority(p.s)>0).sort((a,b)=>priority(b.s)-priority(a.s)||a.i-b.i).slice(0,2).map(p=>p.s);
 return points.map((s,i)=>({id:`check-${t.id}-${i}`,title:t.title,text:plain(s),topics:[t.category,'template:'+t.id],kind:'Medicine & device',url:t.checklistSource||t.source,ref:t.sourceName+(t.page?` · PDF p${t.checklistPage||t.page}`:''),extraUrls:('checklistSources' in t?t.checklistSources:[])?.filter(u=>u!==(t.checklistSource||t.source))}));
})];
export const SMART_TIP_COUNT=pool.length;
export default function SmartTips({context:category,templateId,onReferences,hold=false,onHide}:{context:string;templateId?:string;onReferences:()=>void;hold?:boolean;onHide?:()=>void}){
 const context=templateId&&pool.some(t=>t.topics.includes('template:'+templateId))?'template:'+templateId:category;
 const [mobile,setMobile]=useState(()=>typeof window!=='undefined'&&typeof window.matchMedia==='function'&&window.matchMedia('(max-width: 650px)').matches),[expanded,setExpanded]=useState(false);
 useEffect(()=>{if(typeof window==='undefined'||!window.matchMedia)return;const media=window.matchMedia('(max-width: 650px)');const change=()=>{setMobile(media.matches);setExpanded(false)};change();media.addEventListener('change',change);return()=>media.removeEventListener('change',change)},[]);
 const [tips,setTips]=useState<Tip[]>([]),[paused,setPaused]=useState(false);
 const history=useRef<string[]>([]),displayed=useRef<string[]>([]);
 const trail=useRef<Tip[][]>([]),cursor=useRef(-1);
 const [position,setPosition]=useState(-1);
 const rotate=useCallback(()=>{
  if(cursor.current<trail.current.length-1){cursor.current++;setPosition(cursor.current);const next=trail.current[cursor.current];displayed.current=next.map(t=>t.id);setTips(next);return}
  // Exclude the currently visible cards so manual refresh always changes the batch.
  const result=drawTips(pool.filter(t=>!displayed.current.includes(t.id)),history.current,context,1);
  history.current=[...history.current.filter(id=>!result.history.includes(id)),...result.history];
  displayed.current=result.tips.map(t=>t.id);trail.current=[...trail.current,result.tips].slice(-100);cursor.current=trail.current.length-1;setPosition(cursor.current);setTips(result.tips);
  try{localStorage.setItem('cm-tip-history',JSON.stringify(history.current));}catch{}
 },[context]);
 function previous(){if(cursor.current<=0)return;setPaused(true);cursor.current--;setPosition(cursor.current);const prior=trail.current[cursor.current];displayed.current=prior.map(t=>t.id);setTips(prior)}
 useEffect(()=>{trail.current=[];cursor.current=-1;setPosition(-1);displayed.current=[];try{const saved=JSON.parse(localStorage.getItem('cm-tip-history')||'[]');history.current=Array.isArray(saved)?saved.filter(x=>typeof x==='string'):[]}catch{}rotate()},[rotate]);
 useEffect(()=>{if(paused||hold||(mobile&&!expanded))return;const id=setInterval(()=>{if(document.visibilityState==='visible')rotate()},15000);return()=>clearInterval(id)},[rotate,paused,hold,mobile,expanded]);
 return <aside className="right-panel"><button className="tips-mobile-toggle" aria-label="Smart Tips" aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}><Lightbulb size={19}/><span>Smart Tips</span><ChevronDown size={18} className={expanded?'tips-chevron expanded':'tips-chevron'}/></button><div className="tips-content" hidden={mobile&&!expanded}><div className="tips-head"><span className="bulb"><Lightbulb size={19}/></span><h3>Smart Tips</h3><span className="tiny-dot"/>{onHide&&<button className="text-button tips-hide" onClick={onHide} title="Hide Smart Tips (turn back on with the bulb at the top)">Hide</button>}</div><div className="tip-controls"><button className="icon" disabled={position<=0} onClick={previous} aria-label="Previous tip" title="Previous tip (pauses rotation)"><ChevronLeft size={18}/></button><button className="text-button" onClick={rotate}><RefreshCw size={18}/>Next tip</button><button className="icon" onClick={()=>setPaused(!paused)} aria-label={paused?'Resume tip rotation':'Pause tip rotation'} title={paused?'Resume rotation':'Pause rotation'}>{paused?<Play size={18}/>:<Pause size={18}/>}</button></div><div className="tip-rotation-status">{paused?'Paused':hold?'Paused while counselling':'Auto · 15s'}</div><div className="tip-cards">{tips.map(t=><div className="tip" key={t.id}><span className="tip-number">{context&&t.topics.includes(context)?'RELATED TO YOUR TOPIC':t.kind.toUpperCase()}</span><h4>{t.title}</h4><p>{t.text}</p><a href={t.url} target="_blank" rel="noreferrer">{t.ref}<ArrowUpRight size={12}/></a>{t.extraUrls?.map(u=><a href={u} key={u} target="_blank" rel="noreferrer">Additional source<ArrowUpRight size={12}/></a>)}</div>)}</div><button className="tip-library-link" onClick={onReferences}><BookOpen size={18}/>References<ArrowUpRight size={16}/></button></div></aside>
}

export function stripOutcome(text='') {
 return text.replace(/\s*(?:Patient|Caregiver) understood(?: and (?:was )?able to demonstrate the technique)?\.?\s*$/i,'').trim();
}
export function counsellingPoints(template) {
 const text=stripOutcome(template.text||'');
 const parts=text.split(/\s*•\s*/);
 if(parts.length>1)return {intro:parts.shift().trim(),points:parts.map(s=>s.trim()).filter(Boolean)};
 const lines=text.split(/\n+/).map(s=>s.replace(/^[-*]\s+/, '').trim()).filter(Boolean);
 return {intro:`Counselled on ${template.title}:`,points:lines};
}
// Free-text details read as the pharmacist's own sentences in the note: no field label, each line capitalised and ending with a full stop.
export function noteDetails(details=''){return details.split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const c=l[0].toUpperCase()+l.slice(1);return /[.!?)]$/.test(c)?c:c+'.'}).join('\n')}
export function buildNote(model,checked,outcome,details='') {
 const points=model.points.filter(p=>checked.includes(p));
 if(!points.length)return '';
 return [model.intro,...points.map(p=>'• '+p),noteDetails(details),outcome.trim()].filter(Boolean).join('\n');
}
const key='counselr-counselling-selections';
export function readSelections(storage,template) {
 try {const entry=JSON.parse(storage.getItem(key)||'{}')[template.id];return entry?.text===template.text?entry.points.filter(p=>counsellingPoints(template).points.includes(p)):[]}catch{return []}
}
export function writeSelections(storage,template,points) {
 try {const data=JSON.parse(storage.getItem(key)||'{}');data[template.id]={text:template.text,points};storage.setItem(key,JSON.stringify(data))}catch{}
}
export function clearSelections(storage){try{storage.removeItem(key)}catch{}}
export function syncSelectionAccount(storage,accountId) {
 try{const prior=storage.getItem(key+'-account');if(prior!==accountId){if(prior!==null||accountId)clearSelections(storage);storage.setItem(key+'-account',accountId)}}catch{}
}
export const outcomes=['Patient understood.','Caregiver understood.','Further reinforcement required.','Other'];
export const demonstrationOutcome='Patient understood and able to demonstrate the technique.';
export function isDevice(template){return /demonstrate the technique/i.test(template.text)||/inhaler|insulin|device/i.test(template.category||'')}
// MyPhIS notes: 2,000 characters is the hard maximum.
export const phisMaxLength=2000;
export function noteLengthStatus(length){return length>phisMaxLength?'over':'ok'}
// Short labels for the one-tap outcome buttons; the note always records the full outcome sentence.
const outcomeLabels={'Patient understood.':'Patient understood','Caregiver understood.':'Caregiver understood','Further reinforcement required.':'Needs reinforcement','Patient understood and able to demonstrate the technique.':'Demonstrated technique','Other':'Other…'};
export function outcomeLabel(outcome){return outcomeLabels[outcome]||outcome}
export function outcomeChoices(template){return [...outcomes.slice(0,-1),...(isDevice(template)?[demonstrationOutcome]:[]),'Other']}
// Splits "Injection sites: rotate…" into a scannable label and the rest; points without a short leading label stay whole.
export function pointLabel(point){const m=/^([^:]{2,40}):\s+(.+)$/s.exec(point);return m&&!/https?$/i.test(m[1])?{label:m[1],rest:m[2]}:{label:'',rest:point}}
// Note bar on phones and portrait tablets: 'after-tick' (default) hides it until a point is ticked, then shows a slim bar that opens on tap; 'always' keeps the full bar. Remembered per device.
export const noteBarKey='cm-note-bar';
export function readNoteBarMode(storage){try{return storage?.getItem(noteBarKey)==='always'?'always':'after-tick'}catch{return 'after-tick'}}
export function writeNoteBarMode(storage,mode){try{storage?.setItem(noteBarKey,mode==='always'?'always':'after-tick')}catch{}}

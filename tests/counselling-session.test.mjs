import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import * as logic from '../lib/counselling-session.mjs';
const templates=JSON.parse(fs.readFileSync('lib/shared-seed.json'));
const storage=()=>{const data=new Map();return{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)}};
test('all 181 shared templates map exact counselling text to selectable points, preserving codes and removing default outcomes',()=>{
 for(const t of templates){const model=logic.counsellingPoints(t);assert(model.points.length>=2,t.title);assert(model.points.every(p=>t.text.includes(p)),t.title);assert(!model.points.some(p=>/Patient understood\.?$/.test(p)),t.title);const note=logic.buildNote(model,model.points,'Further reinforcement required.');assert.equal(note,[model.intro,...model.points.map(p=>'• '+p),'Further reinforcement required.'].join('\n'));if(t.id.startsWith('kkm-methadone-category-'))assert(note.startsWith('Counselling code:'));}
});
test('personal multiline and legacy prose templates remain usable without inventing clinical content',()=>{
 for(const text of ['Take after food.\nReport rash.\nPatient understood.','Discussed administration and adherence. Patient understood.']){const m=logic.counsellingPoints({title:'Personal',text});assert(m.points.length);assert(m.points.every(p=>text.includes(p)));assert(!logic.buildNote(m,m.points,'Further reinforcement required.').includes('Patient understood.'));}
});
test('selections survive reopening, stay per template, invalidate changed content and clear on logout/account change',()=>{
 const s=storage(),a=templates[0],b=templates[1],points=logic.counsellingPoints(a).points.slice(0,2);
 logic.syncSelectionAccount(s,'');logic.writeSelections(s,a,points);assert.deepEqual(logic.readSelections(s,a),points);assert.deepEqual(logic.readSelections(s,b),[]);assert.deepEqual(logic.readSelections(s,{...a,text:a.text+' changed'}),[]);
 logic.syncSelectionAccount(s,'');assert.deepEqual(logic.readSelections(s,a),points);logic.syncSelectionAccount(s,'account-a');assert.deepEqual(logic.readSelections(s,a),[]);logic.writeSelections(s,a,points);logic.syncSelectionAccount(s,'account-b');assert.deepEqual(logic.readSelections(s,a),[]);logic.writeSelections(s,a,points);logic.clearSelections(s);assert.deepEqual(logic.readSelections(s,a),[]);assert.deepEqual(logic.readSelections(storage(),a),[]);
});
function harness(template,s=storage(),local){
 const slots=[];let index=0;const React={useEffect(){},useState(init){const i=index++;if(!(i in slots))slots[i]=typeof init==='function'?init():init;return[slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v]},createElement(type,props,...children){return{type,props:props||{},children:children.flat()}}};
 const exports={},copies=[];const code=ts.transpileModule(fs.readFileSync('components/counselling-session.tsx','utf8'),{compilerOptions:{jsx:ts.JsxEmit.React,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(code,{exports,React,require:n=>n==='react'?React:logic,sessionStorage:s,...(local?{localStorage:local}:{})});
 function render(){index=0;return exports.default({template,onCopy:t=>copies.push(t),onPersonalise(){}})}
 const nodes=(node)=>!node||typeof node!=='object'?[]:[node,...(node.children||[]).flatMap(nodes)];
 const find=(predicate)=>nodes(render()).find(predicate);
 return{copies,storage:s,find,button:name=>find(n=>n.type==='button'&&n.children.includes(name)),field:name=>find(n=>n.props['aria-label']===name),checks:()=>nodes(render()).filter(n=>n.type==='input'&&n.props.type==='checkbox'),outcomes:()=>nodes(render()).filter(n=>n.props.role==='radio'),choose:value=>nodes(render()).find(n=>n.props.role==='radio'&&n.props.key===value).props.onClick()};
}
test('actual editor gates copying, excludes unchecked content, resets patient data on reopening and enforces MyPhIS limit',()=>{
 const t=templates.find(t=>t.title==='Accuhaler'),h=harness(t);
 assert(h.button('Copy reviewed note').props.disabled);h.checks()[0].props.onChange();assert(h.button('Copy reviewed note').props.disabled);
 h.choose(logic.demonstrationOutcome);h.field('Individualised details').props.onChange({target:{value:'Loading technique corrected.'}});assert.equal(h.button('Copy reviewed note').props.disabled,false);h.button('Copy reviewed note').props.onClick();assert.equal(h.copies.length,1);assert(h.copies[0].includes(logic.demonstrationOutcome));assert(h.copies[0].includes('Loading technique corrected.'));assert(!h.copies[0].includes(logic.counsellingPoints(t).points[1]));
 const reopened=harness(t,h.storage);assert(reopened.checks()[0].props.checked);assert(reopened.outcomes().every(n=>n.props['aria-checked']===false));assert.equal(reopened.field('Individualised details').props.value,'');assert(reopened.button('Copy reviewed note').props.disabled);assert(!reopened.field('Editable MyPhIS counselling note').props.value.includes('Loading technique corrected.'));
 reopened.choose('Other');assert(reopened.button('Copy reviewed note').props.disabled);reopened.field('Other counselling outcome').props.onChange({target:{value:'Review needed.'}});reopened.field('Editable MyPhIS counselling note').props.onChange({target:{value:'x'.repeat(2001)}});assert(reopened.button('Copy reviewed note').props.disabled);reopened.button('Copy reviewed note').props.onClick();assert.equal(reopened.copies.length,0);
 reopened.button('Reset selections').props.onClick();assert(reopened.checks().every(n=>!n.props.checked));assert.deepEqual(logic.readSelections(h.storage,t),[]);
});
test('notes stay copyable up to the 2,000-character maximum with no recommended-length wording',()=>{
 assert.equal(logic.noteLengthStatus(1801),'ok');assert.equal(logic.noteLengthStatus(2000),'ok');assert.equal(logic.phisRecommendedLength,undefined);assert.equal(logic.noteLengthStatus(2001),'over');
 const t=templates.find(t=>t.title==='Accuhaler'),h=harness(t);
 h.checks()[0].props.onChange();h.choose('Patient understood.');
 h.field('Editable MyPhIS counselling note').props.onChange({target:{value:'x'.repeat(1900)}});
 const count=h.find(n=>n.props.role==='status');assert.doesNotMatch(count.props.className,/near-limit/);assert.doesNotMatch(JSON.stringify(count.children),/recommended|1,800/);assert.doesNotMatch(JSON.stringify(h.find(n=>/session-hint/.test(n.props?.className||'')).children),/recommended/);assert.equal(h.button('Copy reviewed note').props.disabled,false);
 h.button('Copy reviewed note').props.onClick();assert.equal(h.copies.length,1);assert.equal(h.copies[0].length,1900);
 h.field('Editable MyPhIS counselling note').props.onChange({target:{value:'x'.repeat(2001)}});assert.match(h.find(n=>n.props.role==='status').props.className,/over-limit/);assert(h.button('Copy reviewed note').props.disabled);
});
test('one-tap outcomes record the full outcome sentence, and device-only outcomes stay on device templates',()=>{
 const device=templates.find(t=>t.title==='Accuhaler'),plain=templates.find(t=>!logic.isDevice(t));
 assert(logic.outcomeChoices(device).includes(logic.demonstrationOutcome));assert(!logic.outcomeChoices(plain).includes(logic.demonstrationOutcome));
 assert.equal(logic.outcomeLabel('Further reinforcement required.'),'Needs reinforcement');
 const h=harness(plain);h.checks()[0].props.onChange();h.choose('Further reinforcement required.');
 assert(h.outcomes().find(n=>n.props.key==='Further reinforcement required.').props['aria-checked']);
 h.button('Copy reviewed note').props.onClick();assert(h.copies[0].endsWith('Further reinforcement required.'));
});
test('ticks carried over from earlier in the session are flagged and can be cleared in one tap',()=>{
 const t=templates.find(t=>t.title==='Accuhaler'),first=harness(t);
 assert.equal(first.find(n=>n.props.className==='carried-banner'),undefined);
 first.checks()[0].props.onChange();first.checks()[1].props.onChange();
 const next=harness(t,first.storage),banner=next.find(n=>n.props.className==='carried-banner');
 assert(banner);const text=n=>typeof n==='object'&&n?(n.children||[]).map(text).join(''):String(n);assert(text(banner).includes('2 points are still ticked'));
 next.button('Clear all').props.onClick();assert(next.checks().every(n=>!n.props.checked));assert.deepEqual(logic.readSelections(first.storage,t),[]);assert.equal(next.find(n=>n.props.className==='carried-banner'),undefined);
 next.checks()[0].props.onChange();const kept=harness(t,first.storage);kept.button('Keep').props.onClick();assert.equal(kept.find(n=>n.props.className==='carried-banner'),undefined);assert(kept.checks()[0].props.checked);
});
test('point labels split only on a short leading label and keep the exact point text',()=>{
 assert.deepEqual(logic.pointLabel('Injection sites: Rotate abdomen.'),{label:'Injection sites',rest:'Rotate abdomen.'});
 assert.equal(logic.pointLabel('Take with food; avoid alcohol.').label,'');
 for(const t of templates)for(const p of logic.counsellingPoints(t).points){const l=logic.pointLabel(p);assert.equal(l.label?l.label+': '+l.rest:l.rest,p.replace(/^([^:]{2,40}):\s+/,'$1: '),t.title)}
});
test('after copying, "Start next patient" clears ticks and hands back to search',()=>{
 const t=templates.find(t=>t.title==='Accuhaler'),s=storage();let next=0;
 const slots=[];let index=0;const React={useEffect(){},useState(init){const i=index++;if(!(i in slots))slots[i]=typeof init==='function'?init():init;return[slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v]},createElement(type,props,...children){return{type,props:props||{},children:children.flat()}}};
 const exports={};const code=ts.transpileModule(fs.readFileSync('components/counselling-session.tsx','utf8'),{compilerOptions:{jsx:ts.JsxEmit.React,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 vm.runInNewContext(code,{exports,React,require:n=>n==='react'?React:logic,sessionStorage:s,window:{addEventListener(){},removeEventListener(){}}});
 const render=()=>{index=0;return exports.default({template:t,onCopy(){},onPersonalise(){},onNextPatient(){next++}})};
 const nodes=n=>!n||typeof n!=='object'?[]:[n,...(n.children||[]).flatMap(nodes)];const find=p=>nodes(render()).find(p);
 assert.equal(find(n=>n.props.className==='text-button next-patient'),undefined);
 find(n=>n.type==='input'&&n.props.type==='checkbox').props.onChange();find(n=>n.props.role==='radio').props.onClick();
 find(n=>n.type==='button'&&n.children.includes('Copy reviewed note')).props.onClick();
 find(n=>n.props.className==='text-button next-patient').props.onClick();
 assert.equal(next,1);assert.deepEqual(logic.readSelections(s,t),[]);assert(nodes(render()).filter(n=>n.props.role==='radio').every(n=>n.props['aria-checked']===false));
});

test('individualised details join the note as plain sentences, without a field label',()=>{
 const model={intro:'Counselled on Amlodipine:',points:['Daily use: Take at a consistent time.','Missed dose: Never double.']};
 const note=logic.buildNote(model,model.points,'Patient verbalised understanding.','does not understand malay\n  family member will help with doses ');
 assert(!/Individualised details/i.test(note));
 assert.equal(note,'Counselled on Amlodipine:\n• Daily use: Take at a consistent time.\n• Missed dose: Never double.\nDoes not understand Malay.\nFamily member will help with doses.\nPatient verbalised understanding.'.replace('Malay','malay'));
 assert.equal(logic.noteDetails('Loading technique corrected.'),'Loading technique corrected.');
 assert.equal(logic.noteDetails('   \n '),'');
 assert.equal(logic.buildNote(model,model.points,'Patient verbalised understanding.',''),'Counselled on Amlodipine:\n• Daily use: Take at a consistent time.\n• Missed dose: Never double.\nPatient verbalised understanding.');
});

test('phones: the note bar stays hidden until a point is ticked, then a slim bar opens into the outcome and Copy sheet',()=>{
 const t=templates.find(t=>t.title==='Accuhaler'),h=harness(t);
 const bar=()=>h.find(n=>/(^| )session-actions( |$)/.test(n.props?.className||''));
 const toggle=()=>h.find(n=>n.props?.className==='session-bar-toggle');
 const text=n=>typeof n==='object'&&n?(n.children||[]).map(text).join(''):String(n??'');
 assert.match(bar().props.className,/no-ticks/);assert.match(bar().props.className,/sheet-closed/);
 h.checks()[0].props.onChange();
 assert.match(bar().props.className,/has-ticks/);assert.equal(toggle().props['aria-expanded'],false);
 assert.match(text(toggle()),/Note · 1 point ticked/);assert.match(text(toggle()),/Outcome needed/);
 h.checks()[1].props.onChange();assert.match(text(toggle()),/2 points ticked/);
 toggle().props.onClick();assert.match(bar().props.className,/sheet-open/);assert.equal(toggle().props['aria-expanded'],true);
 // The sheet holds the same outcome chips, counter and Copy as before.
 assert(h.outcomes().length);assert(h.find(n=>n.props.role==='status'));assert(h.button('Copy reviewed note'));
 h.choose('Patient understood.');toggle().props.onClick();assert.match(bar().props.className,/sheet-closed/);assert.match(text(toggle()),/Ready to copy/);
 toggle().props.onClick();h.button('Reset selections').props.onClick();assert.match(bar().props.className,/no-ticks/);assert.match(bar().props.className,/sheet-closed/);
});
test('collapsed note bar applies to phones and portrait tablets with a single-column editor; landscape tablets and desktops keep the full bar',()=>{
 const css=fs.readFileSync('app/globals.css','utf8');
 assert.match(css,/\.session-bar-toggle,\.note-bar-setting\{display:none\}/);
 const at=css.indexOf('@media(max-width:650px),(max-width:1100px) and (orientation:portrait){\n@container (max-width:759px){');assert(at>0);
 const block=css.slice(at);
 assert.match(block,/\.session-actions\.bar-after-tick\.no-ticks\{display:none\}/);
 assert.match(block,/\.session-actions\.bar-after-tick\.sheet-closed>:not\(\.session-bar-toggle\)\{display:none\}/);
 assert.match(block,/\.session-actions\.bar-after-tick \.session-bar-toggle\{display:flex/);
 assert.match(block,/\.note-bar-setting\{display:flex/);
 // "Always show" has no collapse rules of its own, so it keeps the full bar.
 assert.doesNotMatch(css,/\.bar-always[^{]*\{display:none/);
});
test('note bar setting defaults to show after first tick, switches to always show, and is remembered on the device',()=>{
 assert.equal(logic.readNoteBarMode(storage()),'after-tick');assert.equal(logic.readNoteBarMode(null),'after-tick');assert.equal(logic.readNoteBarMode({getItem(){throw new Error('blocked')}}),'after-tick');
 const t=templates.find(t=>t.title==='Accuhaler'),local=storage(),h=harness(t,storage(),local);
 const bar=()=>h.find(n=>/(^| )session-actions( |$)/.test(n.props?.className||''));
 const option=label=>h.find(n=>n.type==='button'&&/note-bar-option/.test(n.props.className||'')&&n.children.includes(label));
 const text=n=>typeof n==='object'&&n?(n.children||[]).map(text).join(''):String(n??'');
 assert.match(bar().props.className,/bar-after-tick/);assert.equal(option('Show after first tick').props['aria-pressed'],true);assert.equal(option('Always show').props['aria-pressed'],false);
 assert.match(text(h.find(n=>n.props?.className==='note-bar-setting')),/^Note bar/);
 option('Always show').props.onClick();
 assert.match(bar().props.className,/bar-always/);assert.equal(option('Always show').props['aria-pressed'],true);assert.equal(local.getItem(logic.noteBarKey),'always');
 const reopened=harness(t,storage(),local);assert.match(reopened.find(n=>/(^| )session-actions( |$)/.test(n.props?.className||'')).props.className,/bar-always/);
 // Outcome radios are unaffected by the setting buttons.
 assert(reopened.outcomes().every(n=>n.props['aria-checked']===false));
 option('Show after first tick').props.onClick();assert.equal(local.getItem(logic.noteBarKey),'after-tick');assert.match(bar().props.className,/bar-after-tick/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import {drawTips} from '../lib/tips-engine.mjs';
function harness(mobile=false){
 const slots=[];let index=0,pending=[],props={context:'',onReferences(){}},timers=new Map(),timerId=0;const visibility={visibilityState:'visible'};
 const changed=(a,b)=>!a||a.length!==b.length||a.some((v,i)=>v!==b[i]);
 const React={useState(initial){const i=index++;if(!(i in slots))slots[i]=typeof initial==='function'?initial():initial;return[slots[i],v=>slots[i]=typeof v==='function'?v(slots[i]):v]},useRef(initial){const i=index++;return slots[i]??=( {current:initial})},useCallback(fn,deps){const i=index++;if(!slots[i]||changed(slots[i].deps,deps))slots[i]={fn,deps};return slots[i].fn},useEffect(fn,deps){const i=index++;if(!slots[i]||changed(slots[i].deps,deps)){const previous=slots[i];slots[i]={deps};pending.push(()=>{previous?.cleanup?.();slots[i].cleanup=fn()})}},createElement(type,props,...children){return{type,props:props||{},children:children.flat()}}};
 const fixtures=[{id:'a',title:'A',text:'Tip A',topics:['Inhalers'],kind:'test',reference:'ref'},{id:'b',title:'B',text:'Tip B',topics:['Inhalers'],kind:'test',reference:'ref'},{id:'c',title:'C',text:'Tip C',topics:['Other'],kind:'test',reference:'ref'}];
 const exports={};const code=ts.transpileModule(fs.readFileSync('components/smart-tips.tsx','utf8'),{compilerOptions:{jsx:ts.JsxEmit.React,module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const local=new Map();vm.runInNewContext(code,{exports,React,require:n=>n==='react'?React:n==='lucide-react'?{}:n.includes('tips-engine')?{drawTips}:n.includes('knowledge.json')?{default:[{id:'ref',url:'https://example.test',title:'Source',edition:'2026'}]}:n.includes('tips.json')?{default:fixtures}:{default:[]},window:{matchMedia:()=>({matches:mobile,addEventListener(){},removeEventListener(){}})},document:visibility,localStorage:{getItem:k=>local.get(k)||null,setItem:(k,v)=>local.set(k,v)},setInterval:(fn,ms)=>{timers.set(++timerId,{fn,ms});return timerId},clearInterval:id=>timers.delete(id)});
 function render(next){if(next)props={...props,...next};index=0;let tree=exports.default(props);const jobs=pending;pending=[];jobs.forEach(f=>f());if(jobs.length){index=0;tree=exports.default(props)}return tree}
 function all(node,fn){if(!node||typeof node!=='object')return[];return[...(fn(node)?[node]:[]),...(node.children||[]).flatMap(n=>all(n,fn))]}
 const button=name=>all(render(),n=>n.type==='button'&&(n.props['aria-label']===name||n.children.includes(name)))[0];
 return{render,button,timers,visibility,tip:()=>all(render(),n=>n.type==='h4')[0]?.children[0],tick:()=>{[...timers.values()].forEach(t=>t.fn());render()}};
}
test('tips rotate every 15 seconds, skip hidden tabs, and previous/next revisit the exact tip',()=>{
 const h=harness();h.render();assert.equal([...h.timers.values()][0].ms,15000);assert(h.button('Previous tip').props.disabled);const first=h.tip();h.tick();const second=h.tip();assert.notEqual(first,second);
 h.button('Previous tip').props.onClick();assert.equal(h.tip(),first);assert.equal(h.timers.size,0);assert(h.button('Previous tip').props.disabled);h.button('Next tip').props.onClick();assert.equal(h.tip(),second);
 h.button('Resume tip rotation').props.onClick();h.render();assert.equal(h.timers.size,1);h.visibility.visibilityState='hidden';h.tick();assert.equal(h.tip(),second);h.visibility.visibilityState='visible';h.tick();assert.notEqual(h.tip(),second);
});
test('topic change starts a fresh navigation history with matching tips',()=>{const h=harness();h.render();h.tick();h.render({context:'Inhalers'});assert(['A','B'].includes(h.tip()));assert(h.button('Previous tip').props.disabled)});

test('mobile Smart Tips start collapsed, rotate only when opened, and can collapse again',()=>{const h=harness(true);h.render();assert.equal(h.timers.size,0);const toggle=()=>h.button('Smart Tips');assert.equal(toggle().props['aria-expanded'],false);toggle().props.onClick();h.render();assert.equal(toggle().props['aria-expanded'],true);assert.equal([...h.timers.values()][0].ms,15000);toggle().props.onClick();h.render();assert.equal(toggle().props['aria-expanded'],false);assert.equal(h.timers.size,0)});
test('tips hold still while a template is open and resume when it closes',()=>{
 const h=harness();h.render();assert.equal(h.timers.size,1);
 h.render({hold:true});assert.equal(h.timers.size,0);
 h.render({hold:false});assert.equal(h.timers.size,1);
});
test('Smart Tips start hidden on phones and shown elsewhere until the pharmacist chooses',async()=>{
 const {initialTipsOn}=await import('../lib/tips-setting.mjs');
 assert.equal(initialTipsOn(null,true),false);assert.equal(initialTipsOn(null,false),true);
 assert.equal(initialTipsOn('on',true),true);assert.equal(initialTipsOn('off',false),false);
});
test('the tips panel offers a Hide button only when the page provides one',()=>{
 const h=harness();h.render();assert.equal(h.button('Hide'),undefined);
 let hidden=0;h.render({onHide(){hidden++}});h.button('Hide').props.onClick();assert.equal(hidden,1);
});

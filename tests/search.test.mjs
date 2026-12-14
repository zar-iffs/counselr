import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {searchTemplates,aliasIndex,normalise,snippet} from '../lib/search.mjs';
const templates=JSON.parse(fs.readFileSync('lib/shared-seed.json'));
const groups=JSON.parse(fs.readFileSync('lib/search-aliases.json')).groups;
const aliases=aliasIndex(groups);
const titles=q=>searchTemplates(templates,q,aliases).map(r=>r.template.title);
test('every alias points at a shared template that exists',()=>{
 const ids=new Set(templates.map(t=>t.id));
 for(const g of groups){assert(g.terms.length&&g.ids.length);for(const id of g.ids)assert(ids.has(id),`${g.terms[0]} -> ${id}`);}
});
test('a title match ranks above templates that only mention the word',()=>{
 assert.equal(titles('insulin')[0],'Insulin');
 assert.equal(titles('warfarin')[0],'Warfarin');
 assert.equal(titles('paracetamol')[0],'Paracetamol');
});
test('brands, abbreviations and Malay terms find the right template',()=>{
 assert.equal(titles('ventolin')[0],'Pressurised Metered-dose Inhaler (pMDI)');
 assert.equal(titles('pcm')[0],'Paracetamol');
 assert.equal(titles('Clexane')[0],'Enoxaparin');
 assert.equal(titles('ubat sedut')[0],'Pressurised Metered-dose Inhaler (pMDI)');
 assert(titles('tb').slice(0,9).every(t=>/tuberculosis|rifampicin/i.test(t)),'TB templates come first for tb');
 const r=searchTemplates(templates,'ventolin',aliases)[0];assert.deepEqual(r.reason,{kind:'alias',text:'ventolin'});
});
test('spacing and punctuation do not block a match',()=>{
 assert.equal(titles('eyedrop')[0],'Eye Drops');
 assert.equal(titles('glp-1')[0],'Glucagon like peptide-1 Receptor Agonist (GLP-1 RA)');
 assert.equal(normalise('  Eye-Drops! '),'eye drops');
});
test('body-only matches explain themselves with a snippet, and words must start a word',()=>{
 const r=searchTemplates(templates,'metformin',aliases);assert(r.length>=1);assert.equal(r[0].reason.kind,'body');assert(/metformin/i.test(r[0].reason.text));
 assert.equal(snippet('Avoid grapefruit juice.','juice'),'Avoid grapefruit juice.');
 assert.equal(searchTemplates([{id:'x',title:'Digoxin',category:'',text:'QT-prolonging drugs',checklist:[]}],'tb').length,0);
});
test('an empty query keeps every template in its original order',()=>{
 assert.deepEqual(searchTemplates(templates,'  ',aliases).map(r=>r.template.id),templates.map(t=>t.id));
});
test('topical guide preparations are findable by common names',()=>{for(const [q,id] of [['potassium permanganate','kkm-topical-kmno4'],['kmno4','kkm-topical-kmno4'],['whitfield','kkm-topical-whitfield'],['protopic','kkm-topical-tacrolimus'],['silver nitrate','kkm-topical-silver-nitrate'],['anthralin','kkm-topical-dithranol'],['ung cocois','kkm-111'],['emulsifying ointment','kkm-131']])assert.equal(searchTemplates(templates,q,aliases)[0]?.template.id,id,q);assert(!searchTemplates(templates,'calcitriol',aliases).some(r=>r.template.id==='kkm-121'));});

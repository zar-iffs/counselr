import test from'node:test';import assert from'node:assert/strict';import fs from'node:fs';import ts from'typescript';
import{canRead,canDeleteTemplate,topicFor}from'../lib/content-policy.mjs';
const notes=JSON.parse(fs.readFileSync('lib/shared-seed.json'));
test('shared library retains original notes and meets MyPhIS target',()=>{assert.equal(notes.filter(t=>!t.id.startsWith('kkm-smoking-')&&!t.id.startsWith('kkm-methadone-category-')&&!t.id.startsWith('kkm-tb-')).length,156);assert.equal(new Set(notes.map(t=>t.id)).size,notes.length);assert(notes.every(t=>t.text.length<=1800&&t.text.includes('Patient understood')&&t.author==='KKM-derived library'));});
test('personal data belongs to the account, not a displayed author',()=>{const record={ownerId:'a',visibility:'private',author:'Guest'};assert(canRead(record,'a'));assert(!canRead(record,'b'));assert(!canRead(record,''));assert(canDeleteTemplate(record,'a'));assert(!canDeleteTemplate(record,'b'));assert(!canDeleteTemplate({...record,visibility:'shared'},'a'));});
test('automatic topics and source provenance do not require AI',()=>{assert.equal(topicFor('','Nicotine',''),'Smoking cessation');assert.equal(topicFor('Custom','Insulin',''),'Custom');});
test('migration tree contains no private seeds or Sites authentication',()=>{for(const file of ['server/legacy-private.json','server/legacy-references.json','.openai/hosting.json','app/chatgpt-auth.ts'])assert(!fs.existsSync(file));for(const file of ['app/page.tsx']){const text=fs.readFileSync(file,'utf8');assert(!text.includes('signin-with-chatgpt'));assert(!text.includes('oai-authenticated-user-id'));assert(!text.includes('INITIAL_COLLECTION_OWNER_EMAIL'));}});

test('smoking cessation templates separate patch durations and retain source pages',()=>{const added=notes.filter(t=>t.id.startsWith('kkm-smoking-'));assert.equal(added.length,8);assert(added.every(t=>t.category==='Smoking cessation'&&t.checklist.length>=3&&t.source.includes('pharmacy.moh.gov.my')));assert(added.find(t=>t.id.endsWith('patch-16h')).text.includes('remove at bedtime'));assert(added.find(t=>t.id.endsWith('patch-24h')).text.includes('replace after 24 hours'));assert.equal(added.find(t=>t.id.endsWith('varenicline')).page,36);for(const id of ['gum','patch-16h','patch-24h','mouth-spray'])assert(added.find(t=>t.id==='kkm-smoking-'+id).text.endsWith('Patient understood and able to demonstrate the technique.'));});

test('methadone codes 1–9 have distinct searchable names, notes and traceable sources',()=>{const group=notes.filter(t=>t.id.startsWith('kkm-methadone-category-'));assert.equal(group.length,9);assert.equal(new Set(group.map(t=>t.title)).size,9);for(let i=1;i<=9;i++){const t=group.find(t=>t.id.endsWith(String(i).padStart(2,'0')));assert(t);assert(t.text.startsWith('Counselling code: '+i+' — '));assert.equal(t.category,'Methadone');assert(t.text.length<=1800);assert(t.sourceReferences.length>=2);assert(t.checklist.length>=7);assert(t.tags.length>=4);assert(!/lain-lain/i.test(t.title));}assert(group.find(t=>t.id.endsWith('09')).text.includes('prescriber-supervised gradual taper'));assert(group.find(t=>t.id.endsWith('04')).text.includes('clinic will assess'));assert(!group.some(t=>/ganti dos penuh|give half|wait.*before.*ambulance/i.test(t.text)));});

test('Tuberculosis is distinct from anti-infectives and HIV treatment, including old saved categories',async()=>{
 const {categoryFor,normalizeCategory}=await import('../lib/content-policy.mjs');
 assert(!notes.some(t=>t.category==='TB & infections'));
 for(const title of ['Isoniazid','Ethambutol','Pyrazinamide','Rifampicin','TB with HIV co-infection'])assert.equal(categoryFor(title),'Tuberculosis');
 for(const title of ['Clarithromycin','Moxifloxacin','Entecavir'])assert.equal(categoryFor(title),'Anti-infectives');
 for(const title of ['Abacavir','Atazanavir','Dolutegravir'])assert.equal(categoryFor(title),'Antiretrovirals');
 assert.equal(normalizeCategory('TB','Tuberculosis / Tb'),'Tuberculosis');assert.equal(normalizeCategory('TB & infections','Tuberculosis / Tb'),'Tuberculosis');assert.equal(normalizeCategory('TB & infections','Clarithromycin'),'Anti-infectives');assert.equal(normalizeCategory('TB & infections','Abacavir'),'Antiretrovirals');assert.equal(normalizeCategory('My special topic','Tuberculosis'),'My special topic');
});
test('TB initiation and individual medicines have distinct names, warnings and traceable KKM sources',()=>{
 const group=notes.filter(t=>t.category==='Tuberculosis');assert.equal(group.length,9);assert.equal(group.filter(t=>t.id.startsWith('kkm-tb-')).length,8);
 assert.equal(new Set(group.map(t=>t.title)).size,group.length);
 for(const t of group){assert(t.text.length<=1800);assert(t.sourceReferences.length>=2);assert(t.checklist.length>=5);assert(t.text.endsWith('Patient understood.'));assert(!/tell the pharmacist/i.test(t.text));assert(t.sourceReferences.some(r=>r.url.includes('moh.gov.my')))}
 assert(group.find(t=>t.id==='kkm-tb-ethambutol').text.includes('withholding ethambutol and urgent same-day assessment'));
 assert(group.find(t=>t.id==='kkm-tb-isoniazid').text.includes('do not take isoniazid alone for active disease'));
 assert(group.find(t=>t.id==='kkm-tb-initiation').text.includes('individual plan'));
 assert(group.find(t=>t.id==='kkm-tb-streptomycin').text.includes('not part of the routine'));
 assert.equal(group.find(t=>t.id==='kkm-98').checklistPage,317);
 const refs=JSON.parse(fs.readFileSync('lib/knowledge.json'));for(const r of refs)assert(!r.topics.includes('TB & infections'));
});

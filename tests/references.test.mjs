import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ts from 'typescript';
import {referenceTitle} from '../lib/reference-title.mjs';
import * as policy from '../lib/content-policy.mjs';
import * as classification from '../server/source-classification.mjs';
test('blank titles resolve from source metadata with safe fallbacks and user override',()=>{
 assert.equal(referenceTitle({title:'My guide',pageTitle:'Web title'}),'My guide');
 assert.equal(referenceTitle({pageTitle:'Medication &amp; counselling'}),'Medication & counselling');
 assert.equal(referenceTitle({fileName:'Smoking_cessation.pdf'}),'Smoking cessation');
 assert.equal(referenceTitle({url:'https://example.com/docs/inhaler-technique.pdf'}),'inhaler technique');
 assert.equal(referenceTitle({url:'https://example.com/'}),'example.com reference');
});
test('a PDF reference saves with automatic title/topic and account ownership; empty uploads are rejected',async()=>{
 const saved=[];
 const deps={'../lib/reference-title.mjs':{referenceTitle},'./import':{POST:async()=>Response.json({title:'Webpage title'})},'./platform':{identity:async()=>({userId:'owner-a'}),database:()=>({prepare:()=>({bind:(...args)=>({run:async()=>{saved.push(JSON.parse(args[2]))}})})})},'../lib/shared-seed.json':[],'../lib/core-videos.json':[],'../lib/video-source.mjs':{},'../lib/content-policy.mjs':policy,'./source-classification.mjs':classification};
 const code=ts.transpileModule(fs.readFileSync('server/library.ts','utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
 const exports={};new Function('exports','require',code)(exports,n=>{if(!(n in deps))throw Error(n);return deps[n]});
 const post=data=>exports.POST(new Request('https://test/api/library',{method:'POST',body:JSON.stringify({kind:'reference',data})}),{});
 assert.equal((await post({title:'',category:'',entryMethod:'upload',fileName:'Nicotine counselling.pdf',sourceText:'Nicotine replacement counselling.'})).status,200);
 assert.equal(saved[0].title,'Nicotine counselling');assert.equal(saved[0].topics[0],'Smoking cessation');assert.equal(saved[0].ownerId,'owner-a');assert.equal(saved[0].visibility,'private');
 assert.equal((await post({title:'',url:'https://example.com/guide'})).status,200);assert.equal(saved[1].title,'Webpage title');
 assert.equal((await post({title:'',entryMethod:'upload',fileName:'Empty.pdf',sourceText:''})).status,400);
});

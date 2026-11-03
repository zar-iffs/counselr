import test from 'node:test';
import assert from 'node:assert/strict';
import {libraryBackup} from '../lib/library-export.mjs';
const personal={id:'personal',title:'Personalised insulin',text:'My reusable points',category:'Insulin',referenceId:'ref-a'};
const shared={id:'shared',title:'Inhaler',text:'Shared guidance',category:'Inhalers'};
const other={id:'other',title:'Unrelated personal note',text:'Private unrelated content'};
const data={items:[personal,shared,other],fav:['shared','personal'],profiles:[{title:'User'}],userTopics:['Custom'],videos:[{id:'video'}],personalReferences:[{id:'ref-a',title:'Linked reference'},{id:'ref-b',title:'Unrelated reference'}]};
test('full backup preserves templates, references, videos, topics and favourite matching for restore',()=>{const b=libraryBackup(data);assert.equal(b.version,3);assert.deepEqual(b.templates,data.items);assert.deepEqual(b.references,data.personalReferences);assert.deepEqual(b.videos,data.videos);assert.deepEqual(b.topics,data.userTopics);assert.equal(b.favourites.length,2)});
test('favourites export contains only favourites and linked references, regardless of search filtering',()=>{const b=libraryBackup(data,'favourites');assert.deepEqual(b.templates,[personal,shared]);assert.deepEqual(b.references,[data.personalReferences[0]]);assert.deepEqual(b.videos,[]);assert.deepEqual(b.profiles,[]);assert.deepEqual(b.topics,['Insulin','Inhalers']);for(const f of b.favourites)assert(b.templates.some(t=>t.title===f.title&&t.text===f.text));assert(!JSON.stringify(b).includes('Unrelated'));assert.deepEqual(libraryBackup({...data,fav:[]},'favourites').templates,[])});

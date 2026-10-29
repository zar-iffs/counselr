import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {mergeSharedVideos} from '../lib/shared-videos.mjs';
const core=JSON.parse(fs.readFileSync('lib/core-videos.json'));
test('guest and unavailable library responses retain the public BPF playlist',()=>{
 for(const records of [undefined,[],core]) {
  const videos=mergeSharedVideos(core,records);
  assert.equal(videos.filter(v=>v.id==='starting-inhaler-playlist').length,1);
  assert.equal(videos[0].visibility,'shared');
  assert.equal(videos[0].sourceClassification.label,'kkm-derived');
 }
});
test('shared contributions and account videos are retained without duplicating the bundled playlist',()=>{
 const shared={id:'contributed',visibility:'shared'},personal={id:'own',visibility:'private'};
 assert.deepEqual(mergeSharedVideos(core,[...core,shared,personal]),[...core,shared,personal]);
 assert.deepEqual(mergeSharedVideos(core,[]),core);
});

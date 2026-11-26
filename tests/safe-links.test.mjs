import test from 'node:test';
import assert from 'node:assert/strict';
import {safeHttpsUrl,videoLink} from '../lib/safe-links.mjs';
test('reference links only open public HTTPS addresses',()=>{
 assert.equal(safeHttpsUrl('https://www.moh.gov.my/a b.pdf'),'https://www.moh.gov.my/a%20b.pdf');
 for(const bad of ['javascript:alert(1)','data:text/html,x','http://www.moh.gov.my/a.pdf','https://user:pw@example.com/','not a url','',undefined])assert.equal(safeHttpsUrl(bad),undefined,String(bad));
});
test('video links are rebuilt from the validated YouTube id, not the stored url',()=>{
 assert.equal(videoLink({videoId:'dQw4w9WgXcQ',url:'https://phish.example/'}),'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
 assert.equal(videoLink({playlistId:'PL0123456789abc',videoId:'',url:'https://phish.example/'}),'https://www.youtube.com/playlist?list=PL0123456789abc');
 assert.equal(videoLink({videoId:'bad"id',url:'javascript:alert(1)'}),undefined);
 assert.equal(videoLink({url:'https://vimeo.com/1'}),'https://vimeo.com/1');
});

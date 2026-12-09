import test from 'node:test';
import assert from 'node:assert/strict';
import * as videoTools from '../lib/video-source.mjs';
test('video link validation rejects unsupported providers, malformed IDs and fake YouTube paths',()=>{
 for(const url of ['not a link','https://example.com/video','http://youtube.com/watch?v=abcdefghijk','https://youtube.com/watch?v=bad','https://youtube.com/@channel?list=PLabcdefghijk','https://youtube.com.evil.test/watch?v=abcdefghijk'])assert.throws(()=>videoTools.videoSource(url));
 assert.equal(videoTools.videoSource('https://youtu.be/abcdefghijk').videoId,'abcdefghijk');
 assert.equal(videoTools.videoSource('https://www.youtube.com/shorts/abcdefghijk').videoId,'abcdefghijk');
 assert.equal(videoTools.videoSource('https://youtube.com/watch?v=abcdefghijk&list=PLabcdefghijk').playlistId,'PLabcdefghijk');
});

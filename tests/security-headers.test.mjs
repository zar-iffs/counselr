import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
const headers=fs.readFileSync('public/_headers','utf8');
const value=name=>headers.split('\n').find(l=>l.trim().startsWith(name+':'))?.split(/:(.*)/s)[1].trim()||'';
test('pages cannot be framed and keep the baseline headers',()=>{
 assert.equal(value('X-Frame-Options'),'DENY');assert.equal(value('X-Content-Type-Options'),'nosniff');
 assert.match(value('Content-Security-Policy'),/frame-ancestors 'none'/);assert.match(value('Content-Security-Policy'),/object-src 'none'/);assert.match(value('Content-Security-Policy'),/base-uri 'self'/);assert.equal(value('Content-Security-Policy-Report-Only'),'');assert.match(value('Permissions-Policy'),/camera=\(\)/);
});
test('the enforced policy allows every inline script the pages ship',()=>{
 const policy=value('Content-Security-Policy');
 for(const file of ['index.html','public/privacy.html','public/terms.html'])for(const [,code] of fs.readFileSync(file,'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)){
  const hash="'sha256-"+crypto.createHash('sha256').update(code).digest('base64')+"'";assert(policy.includes(hash),`${file} inline script needs ${hash} in public/_headers`);
 }
 for(const need of ['https://www.youtube-nocookie.com','https://fonts.googleapis.com','https://fonts.gstatic.com',"worker-src 'self' blob:"])assert(policy.includes(need),need);
});
test('the policy no longer allows account or database hosts',()=>{const policy=value('Content-Security-Policy');assert(!policy.includes('supabase'));assert.match(policy,/connect-src 'self';/)});

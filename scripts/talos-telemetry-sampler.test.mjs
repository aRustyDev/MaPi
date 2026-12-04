import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSampler} from './talos-telemetry-sampler.mjs';
const secret='synthetic-secret-123456789';
test('detects synthetic credentials but emits only counters',()=>{
 const s=createSampler([secret]);const events=[{event:{request:{headers:{authorization:`Bearer ${secret}`,cookie:'session=abc123','x-api-key':'apikey-example'}}}},{logs:[{message:[`credential ${secret}`]}]}];const data=events.map(x=>JSON.stringify(x,null,4)).join('\n');for(let i=0;i<data.length;i+=7)s.push(data.slice(i,i+7));const result=s.finish();assert.deepEqual(result,{events:2,authorization:1,cookie:1,apiKey:1,knownSecret:2,malformed:0,oversized:0});assert.ok(!JSON.stringify(result).includes(secret));
});
test('handles escaped nested log strings and rejects malformed or oversized streams',()=>{
 const s=createSampler();s.push(JSON.stringify({logs:[{message:['authorization: Bearer token123']}]},null,4));assert.equal(s.finish().authorization,1);
 assert.throws(()=>createSampler().push('not json'));const partial=createSampler();partial.push('{');assert.throws(()=>partial.finish());assert.throws(()=>createSampler().push('{"x":"'+'a'.repeat(1024*1024)));
});
test('does not treat explicit API key redaction as a leak',()=>{const s=createSampler();s.push(JSON.stringify({headers:{'x-api-key':'[redacted]'}}));assert.equal(s.finish().apiKey,0);});

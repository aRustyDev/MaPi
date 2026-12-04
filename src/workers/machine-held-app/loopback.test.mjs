import { test } from 'node:test';
import assert from 'node:assert/strict';
import relay from './loopback.js';
import { timingSafeEqual } from 'node:crypto';
if (!crypto.subtle.timingSafeEqual) crypto.subtle.timingSafeEqual = timingSafeEqual;
const token = 'a'.repeat(64);
const rows = [{projectId:'proj_a',origin:'https://a.machine-stage.invalid'},{projectId:'proj_b',origin:'https://b.machine-stage.invalid'}];
const calls = [];
const env = { HELD_APP_LOOPBACK_TOKEN: token, HELD_APP_LOOPBACK_SCOPE: JSON.stringify(rows), APP: {fetch: async request => { calls.push(request); return new Response('ok'); }}, EVIDENCE: {read: async id => {calls.push(id); return {owner:{id}};}} };
const send = (path, options = {}, e = env) => relay.fetch(new Request(`http://127.0.0.1:8788${path}`, { ...options, headers:{'x-fixture-gate':token,...options.headers} }), e);
test('routes evidence to the selected protected project', async () => {
  calls.length = 0; assert.deepEqual(await (await send('/b/evidence')).json(), {owner:{id:'proj_b'}}); assert.deepEqual(calls,['proj_b']);
  assert.equal((await send('/a/evidence',{}, {...env,HELD_APP_LOOPBACK_SCOPE:'[]'})).status,503);
  assert.equal((await send('/a/evidence',{headers:{'x-fixture-gate':'bad'}})).status,404);
});
test('forwards only permitted routes and preserves credential headers', async () => {
  calls.length=0;
  assert.equal((await send('/a/_mapi/machine/project/status',{headers:{authorization:'Bearer test',cookie:'sid=test','x-api-key':'other'}})).status,200);
  assert.equal(calls[0].url,'https://a.machine-stage.invalid/_mapi/machine/project/status');
  for (const [key,value] of [['authorization','Bearer test'],['cookie','sid=test'],['x-api-key','other']]) assert.equal(calls[0].headers.get(key),value);
  assert.equal(calls[0].headers.get('x-fixture-gate'),null);
  assert.equal((await send('/b/_mapi/admin/projects',{method:'POST',body:'{}'})).status,404);
  assert.equal((await send('/a/_mapi/admin/projects',{method:'POST',body:JSON.stringify({origin:'https://other.invalid'})})).status,403);
  assert.equal((await send('/a/_mapi/machine/project/status',{}, {...env,HELD_APP_LOOPBACK_SCOPE:'[]'})).status,503);
});

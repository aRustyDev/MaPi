import assert from 'node:assert/strict';
import { assertHostedProofCleanup, hostedProofWorkerAbsent, readHostedProofResponse } from './hosted-proof-response.mjs';

assert.equal(await readHostedProofResponse(Response.json(true), '/cleanup'), true);
assert.doesNotThrow(() => assertHostedProofCleanup(true));
for (const response of [false, null, {}, { cleaned: true }]) assert.throws(() => assertHostedProofCleanup(response), /cleanup was not confirmed/);
const proof = { accountId: 'a'.repeat(32), name: 'mapi-recovery-proof-0123456789abcdef', token: 'synthetic' };
assert.equal(await hostedProofWorkerAbsent({ ...proof, fetcher: async () => Response.json({ success: false, errors: [{ code: 10090 }] }, { status: 404 }) }), true);
for (const name of ['mapi-proof-app-0123456789ab', 'mapi-proof-engine-0123456789ab']) assert.equal(await hostedProofWorkerAbsent({ ...proof, name, fetcher: async () => Response.json({ success: false, errors: [{ code: 10090 }] }, { status: 404 }) }), true);
for (const response of [Response.json({ success: false, errors: [{ code: 10000 }] }, { status: 403 }), Response.json({ success: false, errors: [{ code: 10000 }] }, { status: 404 }), Response.json({ success: true }, { status: 200 })]) {
  assert.equal(await hostedProofWorkerAbsent({ ...proof, fetcher: async () => response }), false);
}
assert.equal(await hostedProofWorkerAbsent({ ...proof, name: 'production', fetcher: async () => { throw Error('must not query'); } }), false);
await assert.rejects(() => readHostedProofResponse(new Response('<synthetic body>', { status: 404 }), '/prepare'), /non-JSON HTTP 404, handler marker present: false/);
await assert.rejects(() => readHostedProofResponse(new Response('<synthetic body>', { status: 503, headers: { 'x-proof-handler': '1' } }), '/prepare'), /non-JSON HTTP 503, handler marker present: true/);
await assert.rejects(() => readHostedProofResponse(Response.json({ error: 'synthetic failure' }, { status: 500 }), '/prepare'), /synthetic failure/);
console.log('Hosted proof response handling recognizes JSON booleans and classifies non-JSON origins without exposing bodies.');

import assert from 'node:assert/strict';
import { assertHostedProofCleanup, hostedProofResponseMetadata, hostedProofWorkerAbsent, probeHostedProofRouting, readHostedProofResponse, summarizeHostedProofRouting } from './hosted-proof-response.mjs';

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
const calls = [];
const routing = await probeHostedProofRouting('https://fixture.invalid', 'synthetic-secret', { wait: async () => {}, fetcher: async (url, options = {}) => { calls.push([url, options.method ?? 'GET']); return url.endsWith('/diagnostic-nonjson') ? new Response('fixture', { status: 503, headers: { 'x-proof-handler': '1', 'cf-ray':'private-ray' } }) : new Response(null, { status: 404, headers: { 'x-proof-ready': '1' } }); } });
assert.equal(routing.length, 3); assert(routing.every(sample => sample.readyMarker && sample.handlerMarker && sample.diagnosticStatus === 503));
assert.deepEqual(summarizeHostedProofRouting(routing), { expected: 3, unexpected: 0, unavailable: 0, groups:[{group:0,marked:3,unmarked:0}], anomalies: [] });
assert.deepEqual(summarizeHostedProofRouting([{readyMarker:false,diagnosticStatus:404,handlerMarker:false}, {unavailable:true}]), { expected: 0, unexpected: 1, unavailable: 1, groups:[], anomalies: [{readyMarker:false,diagnosticStatus:404,handlerMarker:false}, {unavailable:true}] });
assert(calls.every(([url, method]) => (url === 'https://fixture.invalid' && method === 'GET') || (url === 'https://fixture.invalid/diagnostic-nonjson' && method === 'POST')));
assert(routing.every(sample=>sample.diagnosticRayPresent&&!sample.readyRayPresent));
assert(routing.every(sample=>sample.readyRayGroup===null&&sample.diagnosticRayGroup===0));
assert(!JSON.stringify(routing).includes('synthetic-secret')&&!JSON.stringify(routing).includes('private-ray'));
let rayCall=0;
const grouped=await probeHostedProofRouting('https://fixture.invalid','synthetic-secret',{count:2,intervalMs:0,fetcher:async url=>{const diagnostic=url.endsWith('/diagnostic-nonjson'),suffix=rayCall++<2?'ABC':'XYZ';return new Response(null,{status:diagnostic?503:404,headers:{'cf-ray':`private-${suffix}`,...(diagnostic?{'x-proof-handler':'1'}:{'x-proof-ready':'1'})}});}});
assert.deepEqual(summarizeHostedProofRouting(grouped).groups,[{group:0,marked:2,unmarked:0},{group:1,marked:2,unmarked:0}]);
assert(!JSON.stringify(grouped).includes('private-')&&!JSON.stringify(grouped).includes('ABC')&&!JSON.stringify(grouped).includes('XYZ'));
const metadata=hostedProofResponseMetadata(new Response('private-body',{status:404,headers:{'content-type':'text/html','cf-ray':'private-ray'}}));
assert.deepEqual(metadata,{status:404,handlerMarker:false,contentType:'html',cloudflareRayPresent:true});assert(!JSON.stringify(metadata).includes('private'));
assert.equal((await probeHostedProofRouting('https://fixture.invalid', 'synthetic-secret', { count: 4, intervalMs: 0, fetcher: async () => new Response(null, { status: 404 }) })).length, 4);
await assert.rejects(() => probeHostedProofRouting('https://fixture.invalid', 'synthetic-secret', { count: 65 }), /invalid routing probe bounds/);
await assert.rejects(() => readHostedProofResponse(new Response('<synthetic body>', { status: 404 }), '/prepare'), /non-JSON HTTP 404, handler marker present: false/);
await assert.rejects(() => readHostedProofResponse(new Response('<synthetic body>', { status: 404, headers: { 'content-type': 'text/html; charset=utf-8', 'cf-ray': 'sensitive-ray' } }), '/prepare'), error => error.message.includes('content type: html, Cloudflare ray present: true') && !error.message.includes('sensitive-ray') && !error.message.includes('synthetic body'));
await assert.rejects(() => readHostedProofResponse(new Response('<synthetic body>', { status: 503, headers: { 'x-proof-handler': '1' } }), '/prepare'), /non-JSON HTTP 503, handler marker present: true/);
await assert.rejects(() => readHostedProofResponse(Response.json({ error: 'synthetic failure' }, { status: 500 }), '/prepare'), /synthetic failure/);
console.log('Hosted proof response handling recognizes JSON booleans and classifies non-JSON origins without exposing bodies.');

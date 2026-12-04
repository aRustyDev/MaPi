// Local adapter compatibility matrix. All identities and secrets are synthetic.
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { BrowserAdapter } from './browser-adapter.mjs';
globalThis.crypto ??= webcrypto;
const entries = new Map(), calls = [];
let missingCsrf = false, issued = 0;
const storage = { async get(k) { return entries.get(k); }, async put(k,v) { entries.set(k,structuredClone(v)); }, async delete(k) { entries.delete(k); } };
const service = { async fetch(request) {
  calls.push([request.method, new URL(request.url).pathname, request.redirect]);
  assert.equal(request.redirect, 'manual');
  if (request.url.endsWith('/self-service/login/browser')) return new Response(null, {status:303, headers:{location:'https://untrusted.example/login?flow=12345678-1234-1234-1234-123456789abc', 'set-cookie':'csrf_token=synthetic; Path=/'}});
  if (request.url.includes('/self-service/login/flows?')) return Response.json({type:'browser', ui:{nodes:missingCsrf ? [] : [{attributes:{name:'csrf_token',value:'synthetic'}}]}});
  throw Error('unexpected backend dispatch');
} };
const authority = { async issue() { issued++; return 'token'; }, async consume() { throw Error('unexpected exchange'); } };
const adapter = new BrowserAdapter({storage, service, baseURL:'https://private.example', authority, admit:async()=>true});
const scope = {projectId:'proj_a', orgId:'org_a', generation:1, origin:'https://a.example'};
const make = (path, method='GET', body, extra={}) => new Request(scope.origin+path, {method, redirect:'manual', headers:{...(method === 'GET' ? {} : {origin:scope.origin,'content-type':'application/json'}),...extra}, ...(body ? {body:JSON.stringify(body)} : {})});
const start = {project_id:scope.projectId,purpose:'login'};
const denied = async (request, expected) => {
  const before = calls.length, response = await adapter.fetch(request, scope);
  assert.equal(response.status, expected);
  assert.equal(response.headers.get('location'), null);
  assert.equal(calls.length, before, 'denied request dispatched to backend');
  assert.equal(issued, 0, 'denied request issued a handoff');
  return response;
};
for (const path of ['/self-service/login/api','/self-service/login/browser','/admin/identities','/__nextgen/flows/']) await denied(make(path),404);
for (const path of ['/__nextgen/flows','/api/v1/flows','/__nextgen/sessions/exchange']) {
  const response = await denied(make(path),405);
  assert.equal(response.headers.get('allow'),'POST');
}
await denied(make('/__nextgen/flows?return_to=https%3A%2F%2Fevil.example','POST',start),403);
await denied(make('/__nextgen/flows','POST',{...start,return_to:'https://evil.example'}),403);
await denied(make('/__nextgen/flows','POST',start,{origin:''}),403);
await denied(make('/__nextgen/flows','POST',start,{origin:'https://foreign.example'}),403);
missingCsrf = true;
let response = await adapter.fetch(make('/__nextgen/flows','POST',start),scope);
assert.equal(response.status,502); assert.equal(response.headers.get('location'),null); assert.equal(entries.size,0); assert.equal(issued,0);
missingCsrf = false;
response = await adapter.fetch(make('/__nextgen/flows','POST',start),scope);
assert.equal(response.status,201); assert.equal(response.headers.get('location'),null);
const id = (await response.json()).id, cookie = response.headers.get('set-cookie').split(';')[0];
assert.deepEqual(calls.map(call=>call[1]), ['/self-service/login/browser','/self-service/login/flows','/self-service/login/browser','/self-service/login/flows']);
await denied(make('/__nextgen/flows/'+id+'/submit','POST',{action:'submit',fields:{identifier:'member@example.invalid',password:'synthetic'}}),403);
await denied(make('/__nextgen/flows/'+id+'/submit/','POST',{}, {cookie}),404);
await denied(make('/__nextgen/flows/flow_1234567890123456','GET',null,{cookie}),403);
assert.equal((await adapter.fetch(make('/__nextgen/flows/'+id,'GET',null,{cookie}),scope)).status,200, 'foreign lookup did not consume live flow');
const head = await denied(new Request(scope.origin+'/__nextgen/flows', {method:'HEAD'}),405);
assert.equal(head.headers.get('allow'),'POST');
const wrongMethod = await denied(make('/__nextgen/flows/'+id,'POST',{}, {cookie}),405);
assert.equal(wrongMethod.headers.get('allow'),'GET');
const state = entries.get('flow:'+id.slice('flow_'.length)); state.expires = Date.now()-1;
await denied(make('/__nextgen/flows/'+id,'GET',null,{cookie}),403);
await denied(make('/__nextgen/flows/'+id+'/submit','POST',{action:'submit',fields:{identifier:'member@example.invalid',password:'synthetic'}},{cookie}),403);
console.log('Adapter compatibility matrix: manual redirects, returns, CSRF, origin, expiry, private paths and methods passed.');

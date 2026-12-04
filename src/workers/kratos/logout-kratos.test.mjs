import assert from 'node:assert/strict';
import { kratosBrowserCleanup, kratosBrowserReceiptCleanup } from './logout-kratos.mjs';
let active = true, submissions = 0, adminStatus = 200, publicStatus = 200;
const service = { async fetch(request) {
  const url = new URL(request.url);
  assert.equal(url.origin, 'https://kratos.example');
  assert.equal(request.headers.get('cookie'), 'synthetic');
  if (url.pathname === '/sessions/whoami') return publicStatus === 200 ? Response.json({active:true, id:'session'}) : new Response(null,{status:publicStatus});
  if (url.pathname === '/self-service/logout/browser') return Response.json({logout_token:'token', logout_url:'https://attacker.invalid/'});
  if (url.pathname === '/self-service/logout') { assert.equal(url.searchParams.get('token'), 'token'); active = false; submissions++; return new Response(null, {status:204}); }
  throw Error('unexpected path');
}};
const admin = { async fetch(request) {
  assert.equal(request.url, 'https://admin.example/sessions/session');
  return adminStatus === 200 ? Response.json({id:'session',active}) : new Response(null,{status:adminStatus});
}};
const cleanup = kratosBrowserCleanup(service, 'https://kratos.example', admin, 'https://admin.example');
publicStatus = 401; assert.equal(await cleanup({}, 'synthetic', 'session'), false);
adminStatus = 503; assert.equal(await cleanup({}, 'synthetic', 'session'), false);
publicStatus = 200; adminStatus = 200;
assert.equal(await cleanup({}, 'synthetic', 'session'), true);
assert.equal(await cleanup({}, 'synthetic', 'session'), true);
assert.equal(submissions, 1);
const receipt = kratosBrowserReceiptCleanup(service, 'https://kratos.example');
publicStatus = 401; assert.equal(await receipt({}, 'synthetic', 'session'), false);
publicStatus = 200; assert.equal(await receipt({}, 'synthetic', 'other-session'), false);
assert.equal(await receipt({}, 'synthetic', 'session'), true);
const failed = kratosBrowserReceiptCleanup({fetch: async () => { throw Error('unavailable'); }}, 'https://kratos.example');
await assert.rejects(failed({}, 'synthetic', 'session'));
console.log('stock browser logout protocol fixture: passed');

import assert from 'node:assert/strict';
import { kratosBrowserCleanup } from './logout-kratos.mjs';
let active = true, submissions = 0;
const service = { async fetch(request) {
  const url = new URL(request.url);
  assert.equal(url.origin, 'https://kratos.example');
  assert.equal(request.headers.get('cookie'), 'synthetic');
  if (url.pathname === '/sessions/whoami') return active ? Response.json({active:true, id:'session'}) : new Response(null, {status:401});
  if (url.pathname === '/self-service/logout/browser') return Response.json({logout_token:'token', logout_url:'https://attacker.invalid/'});
  if (url.pathname === '/self-service/logout') { assert.equal(url.searchParams.get('token'), 'token'); active = false; submissions++; return new Response(null, {status:204}); }
  throw Error('unexpected path');
}};
const cleanup = kratosBrowserCleanup(service, 'https://kratos.example');
assert.equal(await cleanup({}, 'synthetic', 'other'), false);
assert.equal(await cleanup({}, 'synthetic', 'session'), true);
assert.equal(await cleanup({}, 'synthetic', 'session'), true);
assert.equal(submissions, 1);
console.log('stock browser logout protocol fixture: passed');

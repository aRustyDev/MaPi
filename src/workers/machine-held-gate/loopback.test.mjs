import assert from 'node:assert/strict';
import { timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import relay from './loopback.mjs';

crypto.subtle.timingSafeEqual ??= timingSafeEqual;
const token = 'a'.repeat(64), receipt = '01234567-89ab-4cde-8fab-0123456789ab';
const scope = JSON.stringify(['project-a','project-b']);
const calls = [];
const env = { HOLD_LOOPBACK_TOKEN:token, HOLD_LOOPBACK_PROJECTS:scope, HOLD_CONTROL:{
  arm: async (...args) => { calls.push(['arm',...args]); return {state:'armed',receipt}; },
  observe: async (...args) => { calls.push(['observe',...args]); return {state:'held'}; },
  release: async (...args) => { calls.push(['release',...args]); return {state:'released'}; },
} };
const send = (path, data, options = {}) => relay.fetch(new Request(options.url ?? `http://127.0.0.1/${path}`, {method:options.method ?? 'POST', headers:{authorization:options.auth ?? `Bearer ${token}`}, body:options.method === 'GET' ? undefined : JSON.stringify(data)}), options.env ?? env);

test('relay authenticates and confines requests to its two-project map', async () => {
  calls.length = 0;
  assert.equal((await send('arm',{fixture:0,keyId:'disposable'},{auth:'Bearer wrong'})).status,404);
  assert.equal((await send('arm',{fixture:0,keyId:'disposable'},{url:'http://localhost/arm'})).status,404);
  assert.equal((await send('arm',{fixture:0,keyId:'disposable'},{url:'http://127.0.0.1/arm?q=1'})).status,404);
  assert.equal((await send('revoke',{fixture:0,keyId:'disposable'})).status,404);
  assert.equal((await send('arm',{fixture:0,keyId:'disposable',project:'outside'})).status,400);
  assert.equal((await send('arm',{fixture:2,keyId:'disposable'})).status,400);
  assert.equal((await send('arm',{fixture:0,keyId:'disposable'},{env:{...env,HOLD_LOOPBACK_PROJECTS:'["project-a","project-a"]'}})).status,503);
  assert.equal((await send('observe',{fixture:0,receipt:'invalid'})).status,400);
  assert.equal((await send('arm',{fixture:0,keyId:'x'.repeat(3000)})).status,400);
  assert.equal((await send('arm',{fixture:0,keyId:'disposable'},{env:{...env,HOLD_LOOPBACK_TOKEN:undefined}})).status,404);
  assert.equal((await send('arm',{fixture:0,keyId:'disposable'},{env:{...env,HOLD_LOOPBACK_PROJECTS:undefined}})).status,503);
  assert.equal(calls.length,0);
  const armed = await send('arm',{fixture:0,keyId:'disposable'});
  assert.equal(armed.status,200); assert.equal(armed.headers.get('cache-control'),'no-store'); assert.deepEqual(await armed.json(),{state:'armed',receipt});
  assert.deepEqual(await (await send('observe',{fixture:1,receipt})).json(),{state:'held'});
  assert.deepEqual(await (await send('release',{fixture:0,receipt})).json(),{state:'released'});
  assert.deepEqual(calls,[['arm','project-a','disposable'],['observe','project-b',receipt],['release','project-a',receipt]]);
  assert.equal((await send('release',{fixture:0,receipt},{env:{...env,HOLD_CONTROL:{release(){throw Error('private');}}}})).status,503);
});

test('relay config is private and binds only the hold control', async () => {
  const config = JSON.parse(await readFile(new URL('./wrangler.loopback.jsonc',import.meta.url)));
  assert.equal(config.workers_dev,false); assert.equal(config.preview_urls,false); assert.equal(config.routes,undefined);
  assert.deepEqual(config.services,[{binding:'HOLD_CONTROL',service:'mapi-machine-hold-private-staging',entrypoint:'HoldControl',remote:true}]);
});

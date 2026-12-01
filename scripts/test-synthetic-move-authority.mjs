import assert from 'node:assert/strict';
import { readFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

const directory = await mkdtemp(join(tmpdir(), 'mapi-move-authority-'));
const source = await readFile('worker/synthetic-move-authority.js', 'utf8');
const identity = { projectId: 'synthetic', origin: 'https://synthetic.example', sourceObject: 'source', destinationObject: 'destination', moveId: 'move', recoveryEpoch: 'epoch', sourceVersion: 'source-v1', destinationVersion: 'destination-v1', generation: 1 };
const evidence = 'a'.repeat(64);
const options = convertV4MiniflareOptions({ workers: [{ name: 'synthetic-move-authority-test', compatibilityDate: '2026-11-19', bindings: { MAPI_SYNTHETIC_MOVE_AUTH_TOKEN: 'synthetic-secret' }, durableObjects: { AUTHORITY: { className: 'Authority', useSQLite: true } }, modules: [
  { type: 'ESModule', path: 'main.mjs', contents: `import { SyntheticMoveAuthority } from './authority.mjs';
    export class Authority extends SyntheticMoveAuthority { evict() { this.ctx.abort('synthetic eviction'); } }
    export default { async fetch(request, env) {
      const { method, args, objectName = 'synthetic' } = await request.json();
      if (!['read', 'compareAndSwap', 'evict'].includes(method)) return new Response(null, { status: 404 });
      try { return Response.json({ value: await env.AUTHORITY.getByName(objectName)[method](...args) }); }
      catch (error) { return Response.json({ error: String(error.message) }, { status: 400 }); }
    } };` },
  { type: 'ESModule', path: 'authority.mjs', contents: source },
] }], host: '127.0.0.1', port: 0, telemetry: { enabled: false } });
options.resourcePersistencePath = directory;
let runtime = new Miniflare(options);
async function callObject(objectName, method, ...args) {
  const response = await runtime.dispatchFetch('http://synthetic.local/', { method: 'POST', body: JSON.stringify({ objectName, method, args }) });
  const value = await response.json();
  if (!response.ok) throw Error(value.error);
  return value.value;
}
const call = (method, ...args) => callObject('synthetic', method, ...args);
const transition = (revision, phase, input = identity) => call('compareAndSwap', 'synthetic-secret', revision, { identity: input, phase, evidence });
try {
  await assert.rejects(() => call('read', 'wrong'));
  await assert.rejects(() => call('compareAndSwap', 'wrong', -1, { identity, phase: 'prepared', evidence }));
  await assert.rejects(() => callObject('other-project', 'compareAndSwap', 'synthetic-secret', -1, { identity, phase: 'prepared', evidence }));
  assert.equal(await callObject('other-project', 'read', 'synthetic-secret'), null);
  assert.equal(await call('read', 'synthetic-secret'), null);
  await assert.rejects(() => transition(-1, 'committed'));
  await assert.rejects(() => transition(-1, 'prepared', { ...identity, extra: 'unexpected' }));
  await assert.rejects(() => transition(-1, 'prepared', { ...identity, moveId: '\ud800' }));
  await assert.rejects(() => call('compareAndSwap', 'synthetic-secret', -1, { identity, phase: 'prepared', evidence: 'not-a-digest' }));
  assert.equal((await transition(-1, 'prepared')).revision, 0);
  await assert.rejects(() => transition(0, 'fenced', { ...identity, sourceObject: 'other' }));
  assert.equal((await transition(0, 'fenced')).revision, 1);
  await assert.rejects(() => call('evict'));
  assert.equal((await call('read', 'synthetic-secret')).phase, 'fenced');
  assert.equal((await transition(1, 'verified')).revision, 2);
  const outcomes = await Promise.allSettled([transition(2, 'committed'), transition(2, 'aborted')]);
  assert.equal(outcomes.filter(result => result.status === 'fulfilled').length, 1);
  const terminal = await call('read', 'synthetic-secret');
  assert.ok(['committed', 'aborted'].includes(terminal.phase));
  await assert.rejects(() => transition(terminal.revision, terminal.phase));
  await runtime.dispose();
  runtime = new Miniflare(options);
  assert.deepEqual(await call('read', 'synthetic-secret'), terminal);
  console.log('Synthetic move authority passed authorization, immutable identity, CAS, terminal exclusion and restart checks.');
} finally {
  await runtime.dispose();
  await rm(directory, { recursive: true, force: true });
}

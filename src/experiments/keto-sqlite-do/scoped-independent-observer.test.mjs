import { test } from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { parseScopedRecords } from './scoped-record-parser.mjs';
import { createIndependentAccessValidator } from './scoped-independent-witness.mjs';

// Exercise the actual wrapper, scoped handler, permission adapter and witness.
// Only the Worker base and graph are replaced. No sockets or private inputs.
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'cloudflare:workers') return {
      url: 'data:text/javascript,export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env } }',
      shortCircuit: true,
    };
    if (specifier === './worker.js' && context.parentURL === new URL('./scoped-test-worker.js', import.meta.url).href) {
      return { url: 'data:text/javascript,export class KetoGraph {}', shortCircuit: true };
    }
    return next(specifier, context);
  },
});
const { observeScopedHandler, LocalAccessWitness } = await import('./scoped-independent-observer.js');
const { default: handler } = await import('./scoped-test-worker.js');
hooks.deregister();

const ids = Object.fromEntries(['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'witness'].map((key, i) => [key, String(i + 1).repeat(64)]));
const name = JSON.stringify(['tenant-a', 'project-a']);

async function probe(t, { inject, sync, lookupThrows, insertThrows, absent, timeout = 250 } = {}) {
  const hits = [], rows = [], logs = [], background = [];
  t.mock.method(console, 'log', line => logs.push(line));
  const storage = {
    sql: { exec(sql, attempt, trace, expected, calls) {
      if (!sql.startsWith('INSERT')) return;
      if (insertThrows) throw Error('synthetic insert error');
      rows.push({ attempt, trace, expected, calls });
    } },
    sync: sync ?? (async () => {}),
  };
  const witness = new LocalAccessWitness({ storage }, {});
  const graph = {
    idFromName() { return ids.alpha; },
    getByName() {
      hits.push('lookup');
      if (lookupThrows) throw Error('synthetic lookup error');
      return { async check() { hits.push('read'); return { status: 200, allowed: true }; } };
    },
  };
  const env = {
    KETO_INGRESS_OBSERVE: '1', GRAPH: graph, ALT: graph,
    ACCESS_WITNESS: { getByName() { return absent ? undefined : witness; } },
  };
  const wrapped = observeScopedHandler({
    async fetch(req, scoped, ctx) {
      inject?.(scoped, ctx);
      return handler.fetch(req, scoped, ctx);
    },
  }, timeout);
  const ref = randomUUID();
  const req = new Request('http://127.0.0.1/fixture/check', {
    method: 'POST', headers: { 'x-test-identity': 'alpha', 'x-local-observer-attempt': ref },
    body: JSON.stringify({ target: { tenantId: 'tenant-a', projectId: 'project-b',
      action: 'read', resourceType: 'file', resourceId: 'design' } }),
  });
  const response = await wrapped.fetch(req, env, { waitUntil(p) { background.push(p); } });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { decision: 'deny' });
  const attempt = { observerAttempt: ref, trace: response.headers.get('x-keto-local-trace'), identity: 'alpha' };
  const receipts = () => parseScopedRecords(logs.join('\n'), '').filter(row => row.event === 'keto.fixture.settlement');
  const validateIndependentAccess = createIndependentAccessValidator({ attempts: [attempt], dispatches: [0], ids });
  return { hits, rows, receipts, done: Promise.all(background),
    validate: () => validateIndependentAccess([attempt], [], rows, [0], ids, receipts()) };
}

test('ordinary denial has one independently acknowledged empty access list', async t => {
  const result = await probe(t);
  await result.done;
  assert.deepEqual(result.hits, []);
  result.validate();
});

test('nested deferred read after HTTP return is included before settlement', { timeout: 2000 }, async t => {
  const gate = Promise.withResolvers();
  let held;
  const result = await probe(t, { inject(env, ctx) {
    ctx.waitUntil(gate.promise.then(() => {
      held = env.GRAPH.getByName(name);
      ctx.waitUntil(Promise.resolve().then(() => held.check()));
    }));
  } });
  assert.deepEqual(result.hits, []);
  assert.equal(result.rows.length, 0);
  gate.resolve();
  await result.done;
  assert.deepEqual(result.hits, ['lookup', 'read']);
  assert.throws(result.validate, /access before scope denial/);
  assert.throws(() => held.check(), /closed local access/);
  assert.equal(result.hits.length, 2);
});

test('alternate binding and witness are unavailable even by descriptor or enumeration', async t => {
  const result = await probe(t, { inject(env) {
    assert.equal(Object.getOwnPropertyDescriptor(env, 'ALT'), undefined);
    assert.equal(Object.keys(env).includes('ACCESS_WITNESS'), false);
    assert.equal(env.ALT, undefined);
    assert.equal(env.ACCESS_WITNESS, undefined);
  } });
  await result.done;
  assert.deepEqual(result.hits, []);
  assert.throws(result.validate, /access before scope denial/);
});

test('throwing lookup counts as an attempted access', async t => {
  const result = await probe(t, { lookupThrows: true, inject(env) {
    assert.throws(() => env.GRAPH.getByName(name), /lookup error/);
  } });
  await result.done;
  assert.deepEqual(result.hits, ['lookup']);
  assert.throws(result.validate, /access before scope denial/);
});

test('timeout fences retained handles and late work cannot insert a clean record', { timeout: 2000 }, async t => {
  const gate = Promise.withResolvers();
  let saved;
  const result = await probe(t, { timeout: 25, inject(env, ctx) {
    saved = env.GRAPH;
    ctx.waitUntil(gate.promise);
  } });
  await result.done;
  assert.throws(() => saved.getByName(name), /closed local access/);
  gate.resolve();
  await delay(0);
  assert.deepEqual(result.hits, []);
  assert.deepEqual(result.rows, []);
  assert.throws(result.validate, /witness timeout/);
});

for (const [label, options] of [
  ['missing recorder', { absent: true }], ['failed insert', { insertThrows: true }],
  ['rejected sync after visible insert', { sync: async () => { throw Error('lost acknowledgement'); } }],
  ['rejected background task', { inject(env, ctx) { ctx.waitUntil(Promise.reject(Error('failed'))); } }],
]) test(label + ' preserves denial and fails reconciliation', async t => {
  const result = await probe(t, options);
  await result.done;
  assert.equal(result.rows.length, options.sync ? 1 : 0);
  assert.throws(result.validate, /witness write failed/);
});

test('a pending sync cannot hold the response or upgrade a timeout after release', { timeout: 2000 }, async t => {
  const gate = Promise.withResolvers();
  const result = await probe(t, { timeout: 40, sync: () => gate.promise });
  assert.equal(result.rows.length, 1);
  assert.deepEqual(result.receipts(), []);
  await result.done;
  assert.throws(result.validate, /witness timeout/);
  gate.resolve();
  await delay(5);
  assert.deepEqual(result.receipts().map(row => row.status), ['timeout']);
  assert.throws(result.validate, /witness timeout/);
});

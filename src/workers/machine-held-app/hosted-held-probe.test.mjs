import test from 'node:test';
import assert from 'node:assert/strict';
import { createHostedHeldProbe } from './hosted-held-probe.mjs';

const receipt = '00000000-0000-4000-8000-000000000000';

function setup({ freshBytes = 0, staleBytes = 0, revoke = 204, hang = false, cutoff = null, lostRevoke = false, delayedHeld = false } = {}) {
  const events = []; let state = 'armed', finish, releaseObserved, count = 0, machines = 0, open = true, revokes = 0;
  const client = {
    async hold(op) {
      events.push(op);
      if (op === 'arm') return { status: 200, body: { state, receipt } };
      if (op === 'release') { state = 'done'; if (!delayedHeld) finish({ status: 401, bytes: staleBytes }); releaseObserved?.(); return { status: 200, body: { state: 'released' } }; }
      if (state === 'done' && cutoff === 'done') open = false;
      return { status: 200, body: { state } };
    },
    async machine() {
      events.push('machine');
      if (++machines === 1) { state = 'held'; return new Promise(resolve => { finish = resolve; }); }
      return { status: 401, bytes: freshBytes };
    },
    async key() { events.push('revoke'); if (hang) return new Promise(() => {}); if (cutoff === 'revoke') open = false; if (lostRevoke && ++revokes === 1) throw Error('lost acknowledgment'); return { status: lostRevoke ? 409 : revoke }; },
  };
  const probe = createHostedHeldProbe({ client, successCount: () => count++, offering: () => open,
    journalRetired: async () => { events.push('journal'); if (cutoff === 'journal') open = false; }, recordHold: async entry => events.push(entry.event), timeoutMs: 30, cleanupTimeoutMs: 30, pollMs: 1 });
  return { probe, events,
    released: new Promise(resolve => { releaseObserved = resolve; }),
    completeHeld: result => finish(result),
  };
}
const key = { keyId: 'private-key', secret: 'private-secret' };

test('proves parked traffic, immediate empty fresh denial and released stale denial', async () => {
  const { probe, events } = setup();
  assert.deepEqual(await probe(0, key), { passed: true, failedAt: null, cleanup: true });
  assert.deepEqual(events, ['hold-intent', 'arm', 'hold-armed', 'machine', 'observe', 'observe', 'revoke', 'machine', 'observe', 'journal', 'release', 'observe', 'hold-done']);
});

test('rejects nonempty bodies on fresh and stale 401 responses', async () => {
  for (const [option, step] of [['freshBytes', 'fresh'], ['staleBytes', 'stale']]) {
    const { probe } = setup({ [option]: 1 });
    const result = await probe(1, key);
    assert.equal(result.passed, false); assert.equal(result.failedAt, step);
  }
});

test('never releases without retirement and retains the unresolved journal', async () => {
  const { probe, events } = setup({ revoke: 500 });
  assert.deepEqual(await probe(0, key), { passed: false, failedAt: 'revoke', cleanup: false });
  assert.equal(events.includes('release'), false);
  assert.equal(events.includes('hold-done'), false);
  assert.equal(JSON.stringify(await probe(2, key)).includes('private'), false);
});

test('bounds a hung operation and retains the unresolved journal', async () => {
  const { probe, events } = setup({ hang: true });
  assert.equal((await probe(0, key)).cleanup, false);
  assert.equal(events.includes('hold-done'), false);
});

test('limits independent probe concurrency and aborts bounded work', async () => {
  const { probe } = setup({ hang: true });
  const controller = new AbortController();
  const first = probe(0, key, controller.signal);
  const second = probe(1, key, controller.signal);
  assert.deepEqual(await probe(0, key), { passed: false, failedAt: 'admission', cleanup: false });
  controller.abort();
  assert.equal((await first).passed, false);
  assert.equal((await second).passed, false);
});

test('lost arm reply leaves a durable intent and no recorded receipt', async () => {
  const journal = [];
  const probe = createHostedHeldProbe({ client: { hold: async () => { throw Error('lost reply'); }, key: async () => ({ status: 204 }) }, successCount: () => 0, offering: () => true, journalRetired: async () => {}, recordHold: async entry => journal.push(entry), timeoutMs: 30, cleanupTimeoutMs: 30 });
  assert.deepEqual(await probe(0, key), { passed: false, failedAt: 'arm', cleanup: false });
  assert.deepEqual(journal, [{ event: 'hold-intent', fixture: 0, keyId: key.keyId }]);
});

test('does not dispatch an arm before its intent is journaled', async () => {
  const events = [];
  const probe = createHostedHeldProbe({ client: { hold: async () => events.push('arm'), key: async () => ({ status: 204 }) }, successCount: () => 0, offering: () => true, journalRetired: async () => {}, recordHold: async () => { throw Error('disk unavailable'); } });
  assert.deepEqual(await probe(0, key), { passed: false, failedAt: 'intent', cleanup: false });
  assert.deepEqual(events, []);
});

test('lost revoke acknowledgment accepts 409 only for cleanup', async () => {
  const { probe, events } = setup({ lostRevoke: true });
  const result = await probe(0, key);
  assert.equal(result.passed, false); assert.equal(result.failedAt, 'revoke'); assert.equal(result.cleanup, true);
  assert.equal(events.filter(x => x === 'revoke').length, 2);
});

test('rechecks the offer window after revoke, journal and final observation', async () => {
  for (const cutoff of ['revoke', 'journal', 'done']) {
    const { probe, events } = setup({ cutoff });
    const result = await probe(0, key);
    assert.equal(result.passed, false);
    if (cutoff === 'revoke') assert.equal(events.filter(x => x === 'machine').length, 1);
    if (cutoff === 'journal') assert.equal(result.failedAt, 'release');
    if (cutoff === 'done') assert.equal(result.failedAt, 'stale');
  }
});

test('blocks another probe in the same project', async () => {
  const { probe } = setup({ hang: true });
  const first = probe(0, key);
  assert.equal((await probe(0, key)).failedAt, 'admission');
  await first;
});


test('cleanup waits for the actual held HTTP denial after coordinator completion', async () => {
  const { probe, events, released, completeHeld } = setup({ lostRevoke: true, delayedHeld: true });
  const outcome = probe(0, key);
  await released;
  // The coordinator is done while the final Talos RPC still runs.
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(events.includes('hold-done'), false);
  completeHeld({ status: 401, bytes: 0 });
  assert.deepEqual(await outcome, { passed: false, failedAt: 'revoke', cleanup: true });
  assert.equal(events.at(-1), 'hold-done');
});

test('cleanup leaves the hold unresolved when the held transport fails', async () => {
  const { probe, events, released, completeHeld } = setup({ lostRevoke: true, delayedHeld: true });
  const outcome = probe(0, key);
  await released;
  completeHeld(null);
  assert.deepEqual(await outcome, { passed: false, failedAt: 'revoke', cleanup: false });
  assert.equal(events.includes('hold-done'), false);
});

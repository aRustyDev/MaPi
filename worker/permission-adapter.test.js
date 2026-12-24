import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createPermissionAdapter } from './permission-adapter.js';

const caller = { tenantId: 'tenant-a', projectId: 'project-a', principalId: 'alice' };
const target = { tenantId: 'tenant-a', projectId: 'project-a', action: 'read', resourceType: 'project', resourceId: 'resource-a' };

test('checks a fresh, scoped decision after a delegated grant or revoke', async () => {
  const grant = JSON.stringify({ ...target, principalId: caller.principalId });
  const grants = new Set();
  const check = createPermissionAdapter({
    actions: ['read'],
    decide: ({ principalId, ...scope }) => grants.has(JSON.stringify({ ...scope, principalId })) ? 'allow' : 'deny',
  });

  assert.equal(await check(caller, target), 'deny');
  grants.add(grant);
  assert.equal(await check(caller, target), 'allow');
  assert.equal(await check({ ...caller, principalId: 'bob' }, target), 'deny');
  grants.delete(grant);
  assert.equal(await check(caller, target), 'deny');
});

test('rejects scope mismatches and unsupported actions before calling the backend', async () => {
  let calls = 0;
  const check = createPermissionAdapter({
    actions: ['read'],
    decide: () => {
      calls++;
      return 'allow';
    },
  });
  assert.equal(await check(caller, { ...target, tenantId: 'tenant-b' }), 'deny');
  assert.equal(await check(caller, { ...target, projectId: 'project-b' }), 'deny');
  assert.equal(await check(caller, { ...target, action: 'write' }), 'deny');
  assert.equal(await check({ ...caller, principalId: '' }, target), 'deny');
  assert.equal(await check(caller, { ...target, resourceId: '' }), 'deny');
  assert.equal(calls, 0);
});

test('returns unavailable on missing, failed, or malformed backend decisions', async () => {
  const decisions = [undefined, () => { throw new Error('transport failure'); }, () => ({ allowed: true }), () => 'unavailable'];
  for (const decide of decisions) {
    const check = createPermissionAdapter({ actions: ['read'], decide });
    assert.equal(await check(caller, target), 'unavailable');
  }
});


test('does not release a decision after cancellation', async () => {
  const controller = new AbortController();
  let release;
  let started;
  const entered = new Promise(resolve => { started = resolve; });
  const check = createPermissionAdapter({
    actions: ['read'],
    decide: () => {
      started();
      return new Promise(resolve => { release = resolve; });
    },
  });
  const pending = check(caller, target, { signal: controller.signal });
  await entered;
  controller.abort();
  release('allow');
  assert.equal(await pending, 'unavailable');
  assert.equal(await check(caller, target, { signal: controller.signal }), 'unavailable');
});

test('bounded observations distinguish foreign scope, backend denial and recovery', async () => {
  const events = [];
  let calls = 0, decision = 'allow';
  const check = createPermissionAdapter({
    actions: ['read'],
    decide: () => { calls++; return decision; },
  });
  const observed = async (c, t) => { const result = await check.withObservation(c, t); events.push(result.observation); return result.decision; };
  assert.equal(await observed(caller, target), 'allow');
  assert.equal(await observed(caller, { ...target, projectId: 'private-foreign-project' }), 'deny');
  assert.equal(calls, 1);
  decision = 'deny';
  assert.equal(await observed(caller, target), 'deny');
  decision = 'allow';
  assert.equal(await observed(caller, target), 'allow');
  assert.deepEqual(events.map(({ outcome, stage }) => [outcome, stage]), [
    ['allow', 'backend'], ['deny', 'scope'], ['deny', 'backend'], ['allow', 'backend'],
  ]);
  assert.ok(events.every(e => Number.isInteger(e.durationMs) && e.durationMs >= 0 && e.durationMs <= 3600000));
  assert.doesNotMatch(JSON.stringify(events), /tenant|project|alice|resource/);
  const ignoredObserver = createPermissionAdapter({ actions: ['read'], decide: () => 'allow', observe: () => { throw Error('must not be invoked'); } });
  assert.equal(await ignoredObserver(caller, target), 'allow');
});


test('does not invoke arbitrary observation callbacks on the authorization path', async () => {
  let calls = 0;
  for (const observe of [
    () => { calls++; throw Error('private-marker'); },
    () => { calls++; return Promise.reject(Error('private-marker')); },
    () => { calls++; Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 40); },
  ]) {
    const check = createPermissionAdapter({ actions: ['read'], decide: () => 'allow', observe });
    assert.equal(await check(caller, { ...target, projectId: 'other' }), 'deny');
  }
  assert.equal(calls, 0);
});

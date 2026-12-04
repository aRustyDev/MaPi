import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decideProjectRead } from './adapter.js';
const input = { tenantId: 'tenant', projectId: 'project', principalId: 'alice', action: 'project.read', resourceType: 'project', resourceId: 'project' };
test('maps trusted scope and project.read to a fresh scoped graph check', async () => {
  const calls = [];
  const graphs = { getByName(name) { calls.push(name); return { check(tuple) { calls.push(tuple); return { status: 200, allowed: true }; } }; } };
  assert.equal(await decideProjectRead(graphs, input), 'allow');
  assert.deepEqual(calls, ['["tenant","project"]', { namespace: 'Project', object: 'project', relation: 'read', subject_set: { namespace: 'User', object: 'alice' } }]);
  for (const change of [{ resourceId: 'foreign' }, { action: 'project.write' }, { principalId: '' }]) assert.equal(await decideProjectRead(graphs, { ...input, ...change }), 'unavailable');
  assert.equal(calls.length, 2);
});
test('denies only explicit false and fails closed on backend errors', async () => {
  for (const [result, expected] of [[{ status: 200, allowed: false }, 'deny'], [{ status: 503, allowed: true }, 'unavailable'], [{ status: 200, allowed: 'true' }, 'unavailable'], [null, 'unavailable']]) {
    assert.equal(await decideProjectRead({ getByName: () => ({ check: () => result }) }, input), expected);
  }
  assert.equal(await decideProjectRead({ getByName() { throw Error('offline'); } }, input), 'unavailable');
});

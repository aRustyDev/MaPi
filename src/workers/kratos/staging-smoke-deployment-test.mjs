import { test } from 'node:test';
import assert from 'node:assert/strict';
import { activeVersion, assertTransition } from './staging-smoke-deployment.mjs';
const initial = '11111111-1111-4111-8111-111111111111';
const next = '22222222-2222-4222-8222-222222222222';
const deployments = versions => JSON.stringify([{ versions }]);
test('observes last deployment and requires a single 100 percent version', () => {
  assert.equal(activeVersion(JSON.stringify([{ versions: [{ version_id: initial, percentage: 100 }] }, { versions: [{ version_id: next, percentage: 100 }] }])), next);
  assert.throws(() => activeVersion(deployments([{ version_id: initial, percentage: 50 }, { version_id: next, percentage: 50 }])));
  assert.throws(() => activeVersion(deployments([{ version_id: initial, percentage: 99 }])));
  assert.throws(() => activeVersion('[]'));
});
test('requires a distinct deployed version and exact initial rollback', () => {
  assert.throws(() => assertTransition(initial, initial, 'redeploy'));
  assert.doesNotThrow(() => assertTransition(initial, next, 'redeploy'));
  assert.throws(() => assertTransition(initial, next, 'rollback'));
  assert.doesNotThrow(() => assertTransition(initial, initial, 'rollback'));
});

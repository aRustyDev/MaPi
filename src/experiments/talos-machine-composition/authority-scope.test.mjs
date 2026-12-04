import { test } from 'node:test';
import assert from 'node:assert/strict';
import { authorityScope } from './authority-scope.mjs';
const scopes = [{ projectId: 'proj_a', tenantId: 'tenant-a', principalId: 'principal-a' }, { projectId: 'proj_b', tenantId: 'tenant-b', principalId: 'principal-b' }];
test('authority scope selects only the configured synthetic project and graph', () => {
  const raw = JSON.stringify(scopes);
  assert.deepEqual(authorityScope('1', raw, { fixture: 1 }), { project: 'proj_b', graph: JSON.stringify(['tenant-b', 'proj_b']) });
  for (const input of [null, {}, { fixture: 2 }, { fixture: 0, projectId: 'proj_b' }, { fixture: '0' }]) assert.equal(authorityScope('1', raw, input), null);
  assert.equal(authorityScope('0', raw, { fixture: 0 }), null);
  assert.equal(authorityScope('1', JSON.stringify([scopes[0], { ...scopes[1], projectId: 'proj_a' }]), { fixture: 0 }), null);
  assert.equal(authorityScope('1', 'invalid', { fixture: 0 }), null);
});

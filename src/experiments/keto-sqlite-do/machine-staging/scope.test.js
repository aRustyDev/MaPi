import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import policy from './policy.js';
import { fixtures, validDecisionInput } from './scope.js';
const row = { tenantId: 'tenant-a', projectId: 'proj_a', principalId: 'alice' };
const input = { ...row, action: 'project.read', resourceType: 'project', resourceId: row.projectId };
test('policy bytes match the synthetic OPL artifact', () => assert.equal(policy, readFileSync(new URL('../machine-fixture/policy.keto.ts', import.meta.url), 'utf8')));
test('trusted scope and configuration fail closed', () => {
  assert.equal(fixtures(undefined), null);
  assert.equal(validDecisionInput(input, fixtures(undefined)), false);
  const rows = fixtures(JSON.stringify([row]));
  assert.ok(validDecisionInput(input, rows));
  assert.ok(validDecisionInput({ ...input, principalId: 'bob' }, rows));
  for (const invalid of [{ ...input, tenantId: 'other' }, { ...input, projectId: 'proj_other' }, { ...input, resourceId: 'proj_other' }, { ...input, action: 'write' }, { ...input, principalId: '\ud800' }]) assert.equal(validDecisionInput(invalid, rows), false);
  for (const invalid of ['{}', '[{}]', JSON.stringify([row, row]), JSON.stringify([{ ...row, extra: 'x' }])]) assert.equal(fixtures(invalid), null);
});

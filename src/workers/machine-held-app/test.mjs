import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evidenceScope, readEvidence } from './evidence.js';

const rows = [
  { projectId: 'proj_a', origin: 'https://a.machine-stage.invalid' },
  { projectId: 'proj_b', origin: 'https://b.machine-stage.invalid' },
];
const raw = JSON.stringify(rows);
function env(scope) {
  const calls = [];
  return { calls, MAPI_MACHINE_EVIDENCE_SCOPE: scope,
    PROJECT_REGISTRY: { getByName(name) { calls.push(['registry', name]); return { resolveMachine: async origin => { calls.push(['resolve', origin]); const row = rows.find(r => r.origin === origin); return row && { state: 'active', origin, project_id: row.projectId, object_name: row === rows[0] ? 'application' : 'project:00000000-0000-4000-8000-000000000000' }; }, machineEvidence: async () => 'registry evidence' }; } },
    NEXTGEN_APPLICATION: { getByName(name) { calls.push(['owner', name]); return { machineEvidence: async (...args) => { calls.push(args); return 'owner evidence'; } }; } },
  };
}
test('only the two configured projects can read the matching owner', async () => {
  const e = env(raw);
  assert.deepEqual(await readEvidence(e, 'proj_b'), { registry: 'registry evidence', owner: 'owner evidence' });
  assert.deepEqual(e.calls, [['registry', 'projects'], ['resolve', rows[1].origin], ['owner', 'project:00000000-0000-4000-8000-000000000000'], ['proj_b', rows[1].origin]]);
  const rejected = env(raw);
  await assert.rejects(readEvidence(rejected, 'proj_other'));
  assert.deepEqual(rejected.calls, []);
});
test('missing, malformed, duplicate and incorrectly scoped configuration fails before any RPC', async () => {
  for (const scope of [undefined, '{}', '[]', JSON.stringify([rows[0], rows[0]]), JSON.stringify([rows[1], rows[0]]), JSON.stringify([rows[0], {...rows[1], extra: true}])]) {
    assert.equal(evidenceScope(scope), null);
    const e = env(scope);
    await assert.rejects(readEvidence(e, 'proj_a'));
    assert.deepEqual(e.calls, []);
  }
});

test('refuses an inactive or changed registry route before owner access', async () => {
  for (const route of [null, {state: 'moving', origin: rows[0].origin, project_id: 'proj_a', object_name: 'application'}, {state: 'active', origin: rows[0].origin, project_id: 'proj_a', object_name: ''}, {state:'active', origin:rows[0].origin, project_id:'proj_other', object_name:'application'}, {state:'active', origin:rows[1].origin, project_id:'proj_a', object_name:'application'}]) {
    const e = env(raw);
    e.PROJECT_REGISTRY.getByName = () => ({resolveMachine: async () => route});
    await assert.rejects(readEvidence(e, 'proj_a'));
    assert.deepEqual(e.calls, []);
  }
});

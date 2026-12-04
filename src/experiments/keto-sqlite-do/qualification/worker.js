// Synthetic qualification only. The default HTTP handler has no routes.
import { WorkerEntrypoint } from 'cloudflare:workers';
import fixture from '../scoped-test-worker.js';
export { KetoGraph } from '../worker.js';

const identities = new Set(['alpha', 'bob', 'beta', 'gamma']);
const targets = Object.freeze({
  alpha: { tenantId: 'tenant-a', projectId: 'project-a' },
  bob: { tenantId: 'tenant-a', projectId: 'project-a' },
  beta: { tenantId: 'tenant-a', projectId: 'project-b' },
  gamma: { tenantId: 'tenant-b', projectId: 'project-a' },
});
const cycleEdges = [
  { namespace: 'File', object: 'design', relation: 'parents', subject_set: { namespace: 'Folder', object: 'loop' } },
  { namespace: 'Folder', object: 'loop', relation: 'parents', subject_set: { namespace: 'Folder', object: 'loop' } },
];
const budgetEdges = Array.from({ length: 101 }, (_, i) => ({ namespace: 'File', object: 'design', relation: 'parents', subject_set: { namespace: 'Folder', object: `budget-${i}` } }));
async function patchFixed(env, tuples, action) {
  const result = await env.GRAPH.getByName(JSON.stringify(['tenant-a', 'project-a'])).patch(tuples.map(relation_tuple => ({ action, relation_tuple })), null);
  return result.status === 204 ? 'ok' : 'unavailable';
}
async function invoke(env, identity, path, body) {
  const request = new Request(`https://qualification.invalid${path}`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-test-identity': identity }, body: JSON.stringify(body),
  });
  return fixture.fetch(request, env);
}
// Bind this entrypoint only to a trusted, separately controlled fixture relay.
// All identifiers, paths and mutations are selected from this closed set.
export class Qualification extends WorkerEntrypoint {
  async reset() {
    // Delete only this fixture's known edges from its fixed alpha graph.
    const user = object => ({ namespace: 'User', object });
    const tuples = [
      { namespace: 'File', object: 'design', relation: 'owners', subject_set: user('alice') },
      { namespace: 'File', object: 'design', relation: 'viewers', subject_set: user('alice') },
      { namespace: 'File', object: 'design', relation: 'viewers', subject_set: user('bob') },
      { namespace: 'File', object: 'design', relation: 'parents', subject_set: { namespace: 'Folder', object: 'root' } },
      { namespace: 'Folder', object: 'root', relation: 'viewers', subject_set: { namespace: 'Group', object: 'staff', relation: 'members' } },
      { namespace: 'Group', object: 'staff', relation: 'members', subject_set: user('alice') },
    ];
    try {
      return await patchFixed(this.env, [...tuples, ...cycleEdges, ...budgetEdges], 'delete');
    } catch { return 'unavailable'; }
  }
  async seed(kind) {
    if (!['opl', 'policy', 'cycle', 'budget100', 'budget101'].includes(kind)) return 'unavailable';
    try {
      if (kind === 'cycle' || kind === 'budget100' || kind === 'budget101') return await patchFixed(this.env, kind === 'cycle' ? cycleEdges : budgetEdges.slice(0, kind === 'budget100' ? 100 : 101), 'insert');
      return (await invoke(this.env, 'alpha', `/fixture/seed-${kind}`, {})).status === 204 ? 'ok' : 'unavailable';
    }
    catch { return 'unavailable'; }
  }
  async grant(grant) {
    if (typeof grant !== 'boolean') return 'unavailable';
    try { return (await invoke(this.env, 'alpha', '/fixture/grant', { grant })).status === 204 ? 'ok' : 'unavailable'; }
    catch { return 'unavailable'; }
  }
  async check(identity, targetIdentity = identity, mode = 'normal') {
    if (!identities.has(identity) || !identities.has(targetIdentity) || !['normal', 'unknown', 'fault'].includes(mode)) return 'unavailable';
    try {
      const target = { ...targets[targetIdentity], action: 'read', resourceType: mode === 'unknown' ? 'unknown' : 'file', resourceId: 'design' };
      const response = await invoke(this.env, identity, '/fixture/check', { target, fault: mode === 'fault' });
      const result = await response.json();
      return (response.status === 200 && ['allow', 'deny'].includes(result.decision)) ? result.decision : 'unavailable';
    } catch { return 'unavailable'; }
  }
}
export default { fetch() { return new Response(null, { status: 404 }); } };

// Private experimental subset. This is an additional restriction, not an
// equivalent replacement for Nextgen's native resolver or an owner guard.
import { instantiateReactor } from '../wasi.js';
import { decisionPolicy } from './keto-policy.mjs';
const enc = new TextEncoder(), dec = new TextDecoder();
export function evaluateSnapshot(wasm, snapshot, action = 'create', onTupleRead) {
  const p = JSON.parse(snapshot);
  if (p.version !== 1 || p.user.length !== 1 || p.user[0][0] !== p.principal || p.user[0][1] !== 'active') return false;
  const project = p.route.projectId, tuples = [];
  // Match the pinned role hierarchy for direct and same-project team grants.
  const roles = action === 'list' ? ['viewer', 'editor', 'admin'] : ['admin'];
  const relationName = action === 'list' ? 'viewers' : 'admins';
  for (const a of p.assignments) {
    const [, catalog, type, principal, object, relation, scope, team, resource, expiry, revoked] = a;
    if (catalog !== p.catalog[0][0] || object !== 'project' || !roles.includes(relation) || scope !== 'project' || team !== null || resource !== null || expiry !== null || revoked !== null) continue;
    if (type === 'user') tuples.push({namespace:'Project',object:project,relation:relationName,subject_set:{namespace:'User',object:principal}});
    if (type === 'team') tuples.push({namespace:'Project',object:project,relation:relationName,subject_set:{namespace:'Team',object:principal,relation:'members'}});
  }
  for (const [type, user, set, team] of p.members) {
    if (type === 'user' && set === 'team') tuples.push({namespace:'Team',object:team,relation:'members',subject_set:{namespace:'User',object:user}});
  }
  if (tuples.length > 200) throw Error('tuple budget exceeded');
  const reactor = instantiateReactor(wasm, memory => ({read_tuples(ptr,n,out,capacity) {
    // A local interruption must escape the import, not become a valid
    // empty result. The caller discards this one-shot instance on failure.
    onTupleRead?.();
    try {
      const q=JSON.parse(dec.decode(new Uint8Array(memory(),ptr,n)));
      // A direct User subject has a terminal, explicitly empty relation.
      if (!q.namespace || !q.object || typeof q.relation !== 'string' || (q.relation === '' && q.namespace !== 'User')) return -1;
      const selected=tuples.filter(t=>t.namespace===q.namespace && t.object===q.object && t.relation===q.relation && (q.subject_id === undefined || q.subject_id === t.subject_id) && (q.subject_set === undefined || (t.subject_set && q.subject_set.namespace===t.subject_set.namespace && q.subject_set.object===t.subject_set.object && (q.subject_set.relation||'')===(t.subject_set.relation||''))));
      const bytes=enc.encode(JSON.stringify(selected)); if(bytes.length>capacity)return -1;new Uint8Array(memory(),out,bytes.length).set(bytes);return bytes.length;
    } catch { return -1; }
  }}));
  const input=enc.encode(JSON.stringify({policy:decisionPolicy(action),check:{namespace:'Project',object:project,relation:action === 'list' ? 'viewer' : 'admin',subject_set:{namespace:'User',object:p.principal}}}));
  const ptr=reactor.keto_alloc(input.length);new Uint8Array(reactor.memory.buffer,ptr,input.length).set(input);
  const result = reactor.keto_check();
  if (result !== 0 && result !== 1) throw Error('evaluator unavailable');
  return result === 1;
}

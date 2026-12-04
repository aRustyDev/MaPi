// The caller authenticates the user and validates the owner fence in its transaction.
import { instantiateReactor } from '../wasi.js';
const policy = `import { Namespace, Context } from "@ory/keto-namespace-types"
class User implements Namespace {}
class Lifecycle implements Namespace {
 related: { grantees: User[] }
 permits = { use: (ctx: Context): boolean => this.related.grantees.includes(ctx.subject) }
}`;
const actions = new Set(['issue', 'rotate', 'revoke', 'rotationReceipt']);
const object = (project, action) => JSON.stringify([project, action]);
const enc = new TextEncoder(), dec = new TextDecoder();
export function evaluateLifecycleGrant(wasm, {route, principal, action, grants}) {
  if (!route || typeof route.projectId !== 'string' || !route.projectId || typeof principal !== 'string' || !principal || !actions.has(action) || !Array.isArray(grants) || grants.length > 100) throw Error('invalid lifecycle check');
  const tuples = [];
  for (const grant of grants) {
    if (!grant || typeof grant.projectId !== 'string' || typeof grant.principal !== 'string' || !actions.has(grant.action) || !Object.hasOwn(grant, 'revokedAt')) throw Error('invalid lifecycle grant');
    if (grant.projectId === route.projectId && grant.principal === principal && grant.revokedAt === null) tuples.push({namespace:'Lifecycle', object:object(route.projectId, grant.action), relation:'grantees', subject_set:{namespace:'User', object:grant.principal}});
  }
  const reactor = instantiateReactor(wasm, memory => ({read_tuples(ptr,n,out,capacity) {
    try {
      const q = JSON.parse(dec.decode(new Uint8Array(memory(),ptr,n)));
      if (!q.namespace || !q.object || !q.relation) return -1;
      const selected = tuples.filter(t => t.namespace === q.namespace && t.object === q.object && t.relation === q.relation && (q.subject_id === undefined || q.subject_id === t.subject_id) && (q.subject_set === undefined || (q.subject_set.namespace === t.subject_set.namespace && q.subject_set.object === t.subject_set.object && (q.subject_set.relation || '') === '')));
      const bytes = enc.encode(JSON.stringify(selected));
      if (bytes.length > capacity) return -1;
      new Uint8Array(memory(),out,bytes.length).set(bytes); return bytes.length;
    } catch { return -1; }
  }}));
  const input = enc.encode(JSON.stringify({policy, check:{namespace:'Lifecycle', object:object(route.projectId, action), relation:'use', subject_set:{namespace:'User', object:principal}}}));
  const ptr = reactor.keto_alloc(input.length); new Uint8Array(reactor.memory.buffer,ptr,input.length).set(input);
  const result = reactor.keto_check();
  if (result !== 0 && result !== 1) throw Error('evaluator unavailable');
  return result === 1;
}

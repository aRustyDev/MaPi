// Local, explicitly opted-in prototype. The Go caller supplies identity only
// after native authentication; no caller-supplied allow is accepted.
import { projectSnapshot, assertSnapshotUnchanged } from './projection.mjs';
import { evaluateSnapshot } from './keto-profile.mjs';
const decoder = new TextDecoder();
const historical = { includeRevoked: true };
export function createOwnerKetoCheck({sql, wasm, route, inTransaction}) {
  let pending = null;
  const db = { prepare: statement => ({ all: (...args) => sql.exec(statement, ...args).toArray() }) };
  return (memory, ptr, length) => {
    try {
      if (length < 2 || length > 4096) throw Error('invalid check');
      const request = JSON.parse(decoder.decode(new Uint8Array(memory(),ptr,length)));
      const {phase,project,principalType,principal,action} = request;
      if (Object.keys(request).length !== 5 || !['begin','commit'].includes(phase) || principalType !== 'user' || !['create','delete'].includes(action) || typeof principal !== 'string' || !principal) throw Error('unsupported check');
      const current = route();
      if (!current || current.projectId !== project) throw Error('wrong project');
      const binding = JSON.stringify({project,principalType,principal,action,route:current});
      if (phase === 'begin') {
        pending = null;
        if (inTransaction()) throw Error('unexpected transaction');
        const snapshot = projectSnapshot(db,current,principal,historical);
        if (!evaluateSnapshot(wasm,snapshot)) return 0;
        pending = {binding,snapshot};
        return 1;
      }
      if (!inTransaction() || !pending || pending.binding !== binding) throw Error('missing decision');
      const proof = pending; pending = null;
      assertSnapshotUnchanged(db,current,principal,proof.snapshot,historical);
      return 1;
    } catch { pending = null; return 0; }
  };
}

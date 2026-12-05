// Experimental private two-pass owner protocol. State is allocated per
// invocation and is installed only around a synchronous authenticated call.
import { projectSnapshot, assertSnapshotUnchanged } from './projection.mjs';
import { readListState, snapshotWithRevision } from './list-revision.mjs';
const dec=new TextDecoder();
const enc=new TextEncoder();
const snapshotFailures = new WeakMap();

// Only a private fixture owner registers a bounded fault for its own SQL handle.
export function setSnapshotFailure(sql, fail) {
  if (fail === undefined) snapshotFailures.delete(sql);
  else snapshotFailures.set(sql, fail);
}
export function createCapture({sql, route, inTransaction}) {
  const db={prepare:statement=>({all:(...args)=>sql.exec(statement,...args).toArray()})};
  let saved=null, failed=false;
  function check(memory,ptr,length) {
    try {
      if (length<2 || length>4096 || inTransaction()) return 0;
      const x=JSON.parse(dec.decode(new Uint8Array(memory(),ptr,length)));
      if (Object.keys(x).length!==5 || x.phase!=='begin' || x.project!==route.projectId || x.principalType!=='user' || typeof x.principal!=='string' || !x.principal || !['create','delete','list'].includes(x.action)) return 0;
      failed=true;
      snapshotFailures.get(sql)?.(route, x);
      const snapshot = x.action === 'list'
        ? snapshotWithRevision(db, route, x.principal, projectSnapshot)
        : projectSnapshot(db, route, x.principal);
      failed=false;
      saved={binding:{project:x.project,principalType:x.principalType,principal:x.principal,action:x.action,route},snapshot};
    } catch { saved=null; }
    return 0; // Preflight ends before the protected read or write.
  }
  return {check, result:()=>saved, failed:()=>failed};
}
export async function prepareEvaluation(proof, policyDigest) {
  const { binding, snapshot } = proof;
  if (binding.action !== 'list') return { binding, snapshot };
  const authority = JSON.parse(snapshot);
  const { route, adminRevision, datasetEpoch } = authority;
  if (adminRevision === undefined || !datasetEpoch || authority.policyDigest !== policyDigest) {
    throw Error('admin revision unavailable');
  }
  const revision = new Uint8Array(await crypto.subtle.digest('SHA-256',
    enc.encode(JSON.stringify([route, datasetEpoch, adminRevision, policyDigest]))));
  return { binding: { ...binding, policyDigest }, snapshot, revision };
}
export function createReplay({sql,route,inTransaction,proof,revision}) {
  const db={prepare:statement=>({all:(...args)=>sql.exec(statement,...args).toArray()})};
  let admitted=false, consumed=false, accepted=false;
  return (memory,ptr,length)=>{
    try {
      if (length === 64 && accepted && inTransaction() && proof.binding.action === 'list' && revision?.length === 32) {
        const bytes = new Uint8Array(memory(), ptr, length);
        if (dec.decode(bytes.subarray(0, 15)) !== 'mapi-list-state') return 0;
        accepted = false;
        bytes.set(Uint8Array.fromHex(readListState(db).cursor_key));
        bytes.set(revision, 32);
        return length;
      }
      if (length<2 || length>4096 || consumed) return 0;
      const x=JSON.parse(dec.decode(new Uint8Array(memory(),ptr,length)));
      if (Object.keys(x).length!==5 || !['begin','commit'].includes(x.phase)) return 0;
      const binding={project:x.project,principalType:x.principalType,principal:x.principal,action:x.action,route};
      if(JSON.stringify(binding)!==JSON.stringify(proof.binding))return 0;
      if ((x.phase==='begin' && inTransaction()) || (x.phase==='commit' && (!inTransaction() || !admitted))) return 0;
      if(x.phase==='begin') admitted=true;
      else {
        if (x.action === 'list') {
          if (snapshotWithRevision(db, route, x.principal, projectSnapshot) !== proof.snapshot) throw Error('snapshot changed');
          accepted = true;
        } else {
          assertSnapshotUnchanged(db, route, x.principal, proof.snapshot);
        }
        consumed = true;
      }
      return 1;
    } catch { consumed=true; return 0; }
  };
}

export function classifyEvaluation(result, digest, policyDigest) {
  if (!result || result.digest !== digest || typeof result.allowed !== 'boolean' ||
      (policyDigest !== undefined && result.policyDigest !== policyDigest)) return 'unavailable';
  return result.allowed ? 'allow' : 'deny';
}

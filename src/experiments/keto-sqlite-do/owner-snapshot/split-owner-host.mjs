// Experimental private two-pass owner protocol. State is allocated per
// invocation and is installed only around a synchronous authenticated call.
import { projectSnapshot } from './projection.mjs';
import { snapshotWithRevision } from './list-revision.mjs';
const dec=new TextDecoder();
export function createCapture({sql, route, inTransaction}) {
  const db={prepare:statement=>({all:(...args)=>sql.exec(statement,...args).toArray()})};
  let saved=null, failed=false;
  function check(memory,ptr,length) {
    try {
      if (length<2 || length>4096 || inTransaction()) return 0;
      const x=JSON.parse(dec.decode(new Uint8Array(memory(),ptr,length)));
      if (Object.keys(x).length!==5 || x.phase!=='begin' || x.project!==route.projectId || x.principalType!=='user' || typeof x.principal!=='string' || !x.principal || !['create','delete','list'].includes(x.action)) return 0;
      failed=true;
      const snapshot=snapshotWithRevision(db,route,x.principal,projectSnapshot);
      failed=false;
      saved={binding:{project:x.project,principalType:x.principalType,principal:x.principal,action:x.action,route},snapshot};
    } catch { saved=null; }
    return 0; // Preflight always ends before the grant handler can mutate.
  }
  return {check, result:()=>saved, failed:()=>failed};
}
export function createReplay({sql,route,inTransaction,proof}) {
  const db={prepare:statement=>({all:(...args)=>sql.exec(statement,...args).toArray()})};
  let admitted=false, consumed=false;
  return (memory,ptr,length)=>{
    try {
      if (length === 65536 && consumed && inTransaction() && proof.binding.action === 'list') {
        const bytes=new TextEncoder().encode(proof.snapshot);
        if (bytes.length<2 || bytes.length>length) return 0;
        new Uint8Array(memory(),ptr,bytes.length).set(bytes);
        return bytes.length;
      }
      if (length<2 || length>4096 || consumed) return 0;
      const x=JSON.parse(dec.decode(new Uint8Array(memory(),ptr,length)));
      if (Object.keys(x).length!==5 || !['begin','commit'].includes(x.phase)) return 0;
      const binding={project:x.project,principalType:x.principalType,principal:x.principal,action:x.action,route};
      if(JSON.stringify(binding)!==JSON.stringify(proof.binding))return 0;
      if ((x.phase==='begin' && inTransaction()) || (x.phase==='commit' && (!inTransaction() || !admitted))) return 0;
      if(x.phase==='begin') admitted=true;
      else { if (snapshotWithRevision(db,route,x.principal,projectSnapshot)!==proof.snapshot) throw Error('snapshot changed'); consumed=true; }
      return 1;
    } catch { consumed=true; return 0; }
  };
}

export function classifyEvaluation(result, digest) {
  if (!result || result.digest !== digest || typeof result.allowed !== 'boolean') return 'unavailable';
  return result.allowed ? 'allow' : 'deny';
}

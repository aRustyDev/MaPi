// Read-only assessment of the complete lifecycle bracket. The caller
// must authenticate and protect the snapshots, interval, and GET responses.
import {verifyDeploymentPin} from './talos-deployment-pin.mjs';
import {collectHeldDeployment, protectedJson, writePrivateInventory} from './talos-deployment-collector.mjs';
import {readBenchmarkJsonResponse} from './phase1-benchmark-inventory.mjs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const iso = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/;
const time = (value, provider = false) => {
  if (provider && typeof value === 'string') {
    const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d):(\d\d)(?:\.(\d{1,9}))?(Z|[+-]\d\d:\d\d)$/.exec(value);
    if (!m) throw Error('Invalid continuity timestamp');
    const [,y,mo,d,h,mi,sec,fraction='',zone]=m;
    const canonical=`${y}-${mo}-${d}T${h}:${mi}:${sec}.${fraction.slice(0,3).padEnd(3,'0')}Z`;
    const local=Date.parse(canonical);
    if (!Number.isFinite(local) || new Date(local).toISOString()!==canonical) throw Error('Invalid continuity timestamp');
    if(zone==='Z') return local;
    const zh=Number(zone.slice(1,3)), zm=Number(zone.slice(4,6));
    if(zh>23 || zm>59) throw Error('Invalid continuity timestamp');
    return local-(zone[0]==='+' ? 1 : -1)*(zh*60+zm)*60000;
  }
  if (typeof value !== 'string' || !iso.test(value)) throw Error('Invalid continuity timestamp');
  const n = Date.parse(value);
  if (!Number.isFinite(n) || new Date(n).toISOString() !== value.replace(/(?:\.(\d{1,3}))?Z$/, (_, fraction = '') => `.${fraction.padEnd(3, '0')}Z`)) throw Error('Invalid continuity timestamp');
  return n;
};

function envelope(response) {
  if (!response || response.success !== true || (response.errors !== undefined && (!Array.isArray(response.errors) || response.errors.length))) throw Error('Invalid response envelope');
  return response;
}
function metadata(info, count, filtered) {
  if (info === undefined) return;
  if (!info || typeof info !== 'object' || Array.isArray(info) ||
      (info.page !== undefined && info.page !== 1) ||
      (info.per_page !== undefined && info.per_page !== 100) ||
      (info.count !== undefined && info.count !== count) ||
      (info.total_count !== undefined && (!Number.isSafeInteger(info.total_count) || info.total_count < count)) ||
      (info.total_pages !== undefined && (!Number.isSafeInteger(info.total_pages) || info.total_pages < 0 || (filtered && count === 0 && info.total_pages > 1))) ||
      (!filtered && info.total_count !== undefined && count !== Math.min(100, info.total_count)) ||
      (!filtered && info.total_pages !== undefined && info.total_pages < 1) ||
      (!filtered && info.total_pages !== undefined && info.total_count !== undefined && info.total_pages !== Math.ceil(info.total_count / 100))) throw Error('Ambiguous deployment history');
}

// Capture bounds enclose the complete authoritative inventory, including its
// own repeated deployment checks. The injected clock is for synthetic tests.
export async function captureContinuitySnapshot({qualified, provenance, get, now = () => new Date().toISOString()}) {
  verifyDeploymentPin(qualified, qualified?.deployment);
  if (!provenance || provenance.accountId !== qualified.deployment.accountId || typeof get !== 'function') throw Error('Invalid snapshot scope');
  const startedAt = now(); time(startedAt);
  const deployment = await collectHeldDeployment({qualified, provenance, accountId: provenance.accountId, get: async path => envelope(await get(path))});
  const endedAt = now();
  if (time(endedAt) < time(startedAt)) throw Error('Invalid snapshot clock');
  return {startedAt, endedAt, deployment};
}

export async function captureFilteredContinuity({qualified, pre, post, operation, get, now = () => new Date().toISOString()}) {
  if (typeof get !== 'function' || !pre || !post || !operation) throw Error('Incomplete continuity evidence');
  verifyDeploymentPin(qualified, pre.deployment); verifyDeploymentPin(qualified, post.deployment);
  const ps=time(pre.startedAt), pe=time(pre.endedAt), os=time(operation.startedAt), oe=time(operation.endedAt), qs=time(post.startedAt), qe=time(post.endedAt);
  if (!(ps <= pe && pe < os && os < oe && oe < qs && qs <= qe)) throw Error('Incomplete continuity bracket');
  const startedAt=now(); if(time(startedAt)<qe) throw Error('History read precedes postflight');
  const pages=[];
  for (const worker of qualified.deployment.workers) {
    const query = new URLSearchParams({since:pre.startedAt,until:post.endedAt,page:'1',per_page:'100'});
    const path=`/workers/scripts/${encodeURIComponent(worker.name)}/deployments?${query}`;
    const response=await get(path), rows=response?.result?.deployments, info=response?.result_info;
    envelope(response);
    if (!Array.isArray(rows) || rows.length > 100) throw Error('Invalid deployment history');
    metadata(info, rows.length, true);
    for (const row of rows) {
      if (!row || !uuid.test(row.id??'')) throw Error('Invalid deployment history');
      const created=time(row.created_on,true);
      if(created<ps || created>qe) throw Error('Deployment outside requested bracket');
    }
    pages.push({role:worker.role,path,response});
    if(rows.length) throw Error('Deployment changed during bracket');
    const activePath=`/workers/scripts/${encodeURIComponent(worker.name)}/deployments?page=1&per_page=100`;
    const active=await get(activePath), list=active?.result?.deployments, first=list?.[0], meta=active?.result_info;
    envelope(active);
    if (!Array.isArray(list) || !list.length || list.length > 100 || !first || first.id!==worker.deploymentId || !Array.isArray(first.versions) || first.versions.length!==1 || first.versions[0]?.version_id!==worker.versionId || first.versions[0]?.percentage!==100 || time(first.created_on,true)>=ps) throw Error('Active deployment unavailable');
    metadata(meta, list.length, false);
    const seen=new Set();
    for (const row of list) {
      if (!row || !uuid.test(row.id??'') || seen.has(row.id.toLowerCase()) || time(row.created_on,true)>time(first.created_on,true) || !Array.isArray(row.versions) || !row.versions.length || row.versions.some(v=>!v || !uuid.test(v.version_id??'') || !Number.isFinite(v.percentage) || v.percentage<0 || v.percentage>100)) throw Error('Invalid active history');
      seen.add(row.id.toLowerCase());
    }
    pages.push({role:worker.role,path:activePath,response:active});
  }
  const endedAt=now(); if(time(endedAt)<time(startedAt)) throw Error('Invalid history clock');
  return {passed:true,scope:'visible deployment records and exact pre/post pins',startedAt,endedAt,pre,post,operation,pages};
}

// The only online operations are account-scoped GETs; no target values or
// provider responses are printed. All outputs are exclusive mode-0600 files.
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const [command,...args]=process.argv.slice(2);
    if ((command==='snapshot' && args.length!==3) || (command==='check' && args.length!==5) || !['snapshot','check'].includes(command)) throw Error('Invalid command');
    const qualified=await protectedJson(args[0]);
    verifyDeploymentPin(qualified, qualified?.deployment);
    const token=process.env.CLOUDFLARE_API_TOKEN, accountId=qualified.deployment.accountId;
    if(typeof token!=='string' || !token) throw Error('Missing credentials');
    const root=`https://api.cloudflare.com/client/v4/accounts/${accountId}`;
    const get=async path=>{let r;try{r=await fetch(root+path,{headers:{authorization:`Bearer ${token}`},redirect:'error',signal:AbortSignal.timeout(30000)});}catch{throw Error('Inventory unavailable');}if(!r.ok)throw Error('Inventory unavailable');return envelope(await readBenchmarkJsonResponse(r));};
    if(command==='snapshot') {
      const provenance=await protectedJson(args[1]);
      await writePrivateInventory(args[2],await captureContinuitySnapshot({qualified,provenance,get}));
      console.log('Verified deployment snapshot stored.');
    } else {
      const [pre,post,operation]=await Promise.all(args.slice(1,4).map(protectedJson));
      await writePrivateInventory(args[4],await captureFilteredContinuity({qualified,pre,post,operation,get}));
      console.log('Visible deployment history and bracket pins verified.');
    }
  } catch {
    console.error('Deployment continuity unavailable or failed; inspect protected evidence privately.');
    process.exitCode=1;
  }
}

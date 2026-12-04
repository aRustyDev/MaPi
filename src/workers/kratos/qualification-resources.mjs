// Cloudflare's adaptive invocation metrics are sampled and script-scoped.
// They are not an exact peak, exhaustive error count, or version-bound proof.
const query = `query WorkerResources($account: string!, $script: string!, $start: Time!, $end: Time!) {
  viewer { accounts(filter: {accountTag: $account}) {
    workersInvocationsAdaptive(limit: 1000, filter: {scriptName: $script, datetime_geq: $start, datetime_leq: $end}) {
      dimensions { datetime scriptName status }
      sum { requests errors }
      quantiles { cpuTimeP50 cpuTimeP99 memoryUsageBytesP50 memoryUsageBytesP90 memoryUsageBytesP99 memoryUsageBytesP999 }
    }
  } }
}`;
const finite = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const time = v => typeof v === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(v) && Number.isFinite(Date.parse(v)) && new Date(v).toISOString() === v;
export async function observeWorkerResources({account, script, start, end}, {token, fetcher=fetch, signal}={}) {
  if (!/^[a-f0-9]{32}$/.test(account ?? '') || !/^[a-z][a-z0-9-]{0,62}$/.test(script ?? '') || !time(start) || !time(end) || Date.parse(start)>=Date.parse(end) || Date.parse(end)-Date.parse(start)>3_600_000 || typeof token !== 'string' || !token.trim()) throw Error('Invalid resource observation');
  let body;
  try {
    const response=await fetcher('https://api.cloudflare.com/client/v4/graphql',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({query,variables:{account,script,start,end}}),redirect:'error',signal:signal ? AbortSignal.any([signal,AbortSignal.timeout(15000)]) : AbortSignal.timeout(15000)});
    if (!response.ok) throw Error(); body=await response.json();
  } catch { throw Error('Worker resource observation unavailable'); }
  const accounts=body?.data?.viewer?.accounts;
  if (body?.errors?.length || !Array.isArray(accounts) || accounts.length!==1 || !Array.isArray(accounts[0]?.workersInvocationsAdaptive)) throw Error('Invalid resource observation');
  const rows=accounts[0].workersInvocationsAdaptive;
  if (!rows.length || rows.length>=1000) throw Error('Incomplete resource observation');
  const fields=['cpuTimeP50','cpuTimeP99','memoryUsageBytesP50','memoryUsageBytesP90','memoryUsageBytesP99','memoryUsageBytesP999'];
  const samples=rows.map(row=>{
    const d=row?.dimensions, s=row?.sum, q=row?.quantiles;
    if (d?.scriptName!==script || typeof d?.status!=='string' || !/^[A-Za-z][A-Za-z0-9]{0,63}$/.test(d.status) || !Number.isFinite(Date.parse(d.datetime)) || Date.parse(d.datetime)<Date.parse(start) || Date.parse(d.datetime)>Date.parse(end) || !finite(s?.requests) || !finite(s?.errors) || s.errors>s.requests || fields.some(field=>!finite(q?.[field]))) throw Error('Invalid resource observation');
    return {datetime:d.datetime,status:d.status,requests:s.requests,errors:s.errors,quantiles:Object.fromEntries(fields.map(field=>[field,q[field]]))};
  });
  return {script,start,end,sampling:'adaptive',versionBound:false,exactMemoryPeakAvailable:false,samples};
}

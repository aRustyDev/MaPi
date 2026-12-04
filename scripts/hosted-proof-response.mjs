export function hostedProofResponseMetadata(response) {
  const type=(response.headers.get('content-type')??'').toLowerCase();
  return {status:response.status,handlerMarker:response.headers.get('x-proof-handler')==='1',contentType:type.startsWith('text/html')?'html':type.startsWith('text/plain')?'text':type?'other':'missing',cloudflareRayPresent:response.headers.has('cf-ray')};
}

// After an uncertain registration, sample only the fixture's read-only clock.
// Keep ray suffixes in memory and emit only per-observation ordinal groups.
export async function observeHostedProofClockRouting(initial, url, headers, {fetcher=fetch,wait=ms=>new Promise(resolve=>setTimeout(resolve,ms)),count=4}={}) {
  if(!Number.isInteger(count)||count<1||count>8)throw Error('invalid clock observation count');
  const groups=new Map(),group=response=>{const match=/-([A-Z]{3})$/i.exec(response.headers.get('cf-ray')??'');if(!match)return null;const suffix=match[1].toUpperCase();if(!groups.has(suffix))groups.set(suffix,groups.size);return groups.get(suffix);};
  const initialGroup=group(initial),samples=[];
  for(let i=0;i<count;i++){
    if(i)await wait(1000);
    try{const response=await fetcher(url,{method:'POST',headers,signal:AbortSignal.timeout(5000)});samples.push({status:response.status,clockMarker:response.headers.get('x-proof-clock')==='1',rayPresent:response.headers.has('cf-ray'),rayGroup:group(response)});}
    catch{samples.push({unavailable:true});}
  }
  return {initialGroup,samples};
}

export async function readHostedProofResponse(response, endpoint) {
  let body;
  try { body = await response.json(); }
  catch {
    const metadata=hostedProofResponseMetadata(response);
    throw Error(`proof ${endpoint}: non-JSON HTTP ${metadata.status}, handler marker present: ${metadata.handlerMarker}, content type: ${metadata.contentType}, Cloudflare ray present: ${metadata.cloudflareRayPresent}`);
  }
  if (!response.ok) throw Error(`proof ${endpoint}: ${body?.error ?? response.status}`);
  return body;
}

export function assertHostedProofCleanup(value) {
  if (value !== true) throw Error('synthetic cleanup was not confirmed');
}

// Cleanup can instantiate owners after a failed prepare; those constructors
// are not evidence that the prepare reached an owner.
export function hostedPreparePhases(events) {
  const allowed=new Set(['start','complete','reserve','reserve_primary','reserve_other','reserve_done','provision','provision_primary','provision_other','activate_primary','activate_other','login','login_add_primary','login_add_other','login_authenticate','login_session','login_done','seed','custody','holds','client_writer','recovery']);
  const terminals=events.filter(({source,timestamp})=>Number.isFinite(timestamp)&&(source?.event==='proof_failure'&&source?.stage==='/prepare'||source?.event==='proof_prepare'&&source?.phase==='complete')).map(event=>event.timestamp);
  const terminal=terminals.length?Math.min(...terminals):null;
  return events.flatMap(({source,timestamp})=>{if(terminal!==null&&Number.isFinite(timestamp)&&timestamp>terminal)return [];return source?.event==='proof_failure'&&source?.stage==='/prepare'?['failure']:['proof_prepare','proof_prepare_checkpoint'].includes(source?.event)&&allowed.has(source?.phase)?[source.phase]:['proof_owner_provision','proof_owner_constructor'].includes(source?.event)&&['primary','other','unknown'].includes(source?.owner)&&['enter','complete','failure'].includes(source?.phase)&&(source.event!=='proof_owner_constructor'||source.mode==='prepare')?[`owner_${source.owner}_${source.event==='proof_owner_constructor'?'constructor_':''}${source.phase}`]:source?.event==='proof_registry_constructor'&&source.mode==='prepare'&&['enter','complete','failure'].includes(source.phase)?[`registry_constructor_${source.phase}`]:source?.event==='proof_registry_reserve'&&source.mode==='prepare'&&['primary','other','unknown'].includes(source.owner)&&['enter','complete','failure'].includes(source.phase)?[`registry_reserve_${source.owner}_${source.phase}`]:[];});
}

// These fixture endpoints are read-only; never repeat an uncertain prepare.
export async function probeHostedProofRouting(base, token, { fetcher = fetch, wait = ms => new Promise(resolve => setTimeout(resolve, ms)), count = 3, intervalMs = 1000, closeConnection = false } = {}) {
  if(!Number.isInteger(count)||count<1||count>64||!Number.isInteger(intervalMs)||intervalMs<0||intervalMs>3000||typeof closeConnection!=='boolean')throw Error('invalid routing probe bounds');
  const samples=[],rayGroups=new Map();
  const rayGroup=response=>{const match=/-([A-Z]{3})$/i.exec(response.headers.get('cf-ray')??'');if(!match)return null;const suffix=match[1].toUpperCase();if(!rayGroups.has(suffix))rayGroups.set(suffix,rayGroups.size);return rayGroups.get(suffix);};
  for(let i=0;i<count;i++){
    try{
      const ready=await fetcher(base,{...(closeConnection?{headers:{connection:'close'}}:{}),signal:AbortSignal.timeout(5000)});
      const diagnostic=await fetcher(base+'/diagnostic-nonjson',{method:'POST',headers:{authorization:'Bearer '+token,...(closeConnection?{connection:'close'}:{})},signal:AbortSignal.timeout(5000)});
      samples.push({readyStatus:ready.status,readyMarker:ready.headers.get('x-proof-ready')==='1',readyRayPresent:ready.headers.has('cf-ray'),readyRayGroup:rayGroup(ready),diagnosticStatus:diagnostic.status,handlerMarker:diagnostic.headers.get('x-proof-handler')==='1',diagnosticRayPresent:diagnostic.headers.has('cf-ray'),diagnosticRayGroup:rayGroup(diagnostic)});
    }catch{samples.push({unavailable:true});}
    if(i<count-1&&intervalMs)await wait(intervalMs);
  }
  return samples;
}

export function summarizeHostedProofRouting(samples) {
  const counts={expected:0,unexpected:0,unavailable:0},anomalies=[],groups=new Map();
  for(const sample of samples){
    if(sample.unavailable){counts.unavailable++;anomalies.push(sample);continue;}
    for(const [group,marked] of [[sample.readyRayGroup,sample.readyMarker],[sample.diagnosticRayGroup,sample.handlerMarker]])if(Number.isInteger(group)&&group>=0){const row=groups.get(group)??{group,marked:0,unmarked:0};row[marked?'marked':'unmarked']++;groups.set(group,row);}
    if(sample.readyMarker&&sample.diagnosticStatus===503&&sample.handlerMarker)counts.expected++;else{counts.unexpected++;anomalies.push(sample);}
  }
  return {...counts,groups:[...groups.values()].sort((a,b)=>a.group-b.group),anomalies};
}

// This waits only on read-only probes. It never retries a preparation.
export async function awaitStableHostedProofRouting({sample,wait=ms=>new Promise(resolve=>setTimeout(resolve,ms)),onRound=()=>{},maxRounds=8,expectedCount=16}={}) {
  if(typeof sample!=='function'||!Number.isInteger(maxRounds)||maxRounds<1||maxRounds>8||!Number.isInteger(expectedCount)||expectedCount<1||expectedCount>64)throw Error('invalid routing observation bounds');
  for(let round=0;round<maxRounds;round++){
    const counts=summarizeHostedProofRouting(await sample());
    onRound({round,...counts});
    if(counts.expected===expectedCount&&counts.unexpected===0&&counts.unavailable===0)return true;
    if(round+1<maxRounds)await wait(5000);
  }
  return false;
}

// Wrangler can delete the service and then fail an unrelated KV inventory
// request. Only treat its failure as successful after an authenticated,
// specific service-not-found response for one of our disposable fixtures.
export async function hostedProofWorkerAbsent({ accountId, name, token, fetcher = fetch }) {
  if (!/^[a-f0-9]{32}$/.test(accountId) || !/^mapi-(recovery-proof-[0-9a-f]{16}|bootstrap-http-proof-[0-9a-f]{16}-target|proof-(?:app|engine)-[0-9a-f]{12})$/.test(name) || !token) return false;
  try {
    const response = await fetcher(`https://api.cloudflare.com/client/v4/accounts/${accountId}/workers/services/${name}`, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(10000) });
    const body = await response.json();
    return response.status === 404 && body?.success === false && Array.isArray(body.errors) && body.errors.some(error => error.code === 10090);
  } catch { return false; }
}

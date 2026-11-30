export async function readHostedProofResponse(response, endpoint) {
  let body;
  try { body = await response.json(); }
  catch {
    const type = (response.headers.get('content-type') ?? '').toLowerCase();
    const contentType = type.startsWith('text/html') ? 'html' : type.startsWith('text/plain') ? 'text' : type ? 'other' : 'missing';
    throw Error(`proof ${endpoint}: non-JSON HTTP ${response.status}, handler marker present: ${response.headers.get('x-proof-handler') === '1'}, content type: ${contentType}, Cloudflare ray present: ${response.headers.has('cf-ray')}`);
  }
  if (!response.ok) throw Error(`proof ${endpoint}: ${body?.error ?? response.status}`);
  return body;
}

export function assertHostedProofCleanup(value) {
  if (value !== true) throw Error('synthetic cleanup was not confirmed');
}

// These fixture endpoints are read-only; never repeat an uncertain prepare.
export async function probeHostedProofRouting(base, token, { fetcher = fetch, wait = ms => new Promise(resolve => setTimeout(resolve, ms)), count = 3, intervalMs = 1000 } = {}) {
  if(!Number.isInteger(count)||count<1||count>64||!Number.isInteger(intervalMs)||intervalMs<0||intervalMs>3000)throw Error('invalid routing probe bounds');
  const samples=[];
  for(let i=0;i<count;i++){
    try{
      const ready=await fetcher(base,{signal:AbortSignal.timeout(5000)});
      const diagnostic=await fetcher(base+'/diagnostic-nonjson',{method:'POST',headers:{authorization:'Bearer '+token},signal:AbortSignal.timeout(5000)});
      samples.push({readyStatus:ready.status,readyMarker:ready.headers.get('x-proof-ready')==='1',diagnosticStatus:diagnostic.status,handlerMarker:diagnostic.headers.get('x-proof-handler')==='1'});
    }catch{samples.push({unavailable:true});}
    if(i<count-1&&intervalMs)await wait(intervalMs);
  }
  return samples;
}

export function summarizeHostedProofRouting(samples) {
  const counts={expected:0,unexpected:0,unavailable:0},anomalies=[];
  for(const sample of samples){if(sample.unavailable){counts.unavailable++;anomalies.push(sample);}else if(sample.readyMarker&&sample.diagnosticStatus===503&&sample.handlerMarker)counts.expected++;else{counts.unexpected++;anomalies.push(sample);}}
  return {...counts,anomalies};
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

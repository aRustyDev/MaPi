export async function readHostedProofResponse(response, endpoint) {
  let body;
  try { body = await response.json(); }
  catch { throw Error(`proof ${endpoint}: non-JSON HTTP ${response.status}, handler marker present: ${response.headers.get('x-proof-handler') === '1'}`); }
  if (!response.ok) throw Error(`proof ${endpoint}: ${body?.error ?? response.status}`);
  return body;
}

export function assertHostedProofCleanup(value) {
  if (value !== true) throw Error('synthetic cleanup was not confirmed');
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

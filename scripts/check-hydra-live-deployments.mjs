// Compare provider-reported active deployments with explicitly selected
// versions. Module bytes, bindings, assets and propagation are separate checks.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { assertMatchingCandidate } from '../src/workers/hydra-issuer/candidate-manifest.mjs';

const digest = value => createHash('sha256').update(value).digest('hex');
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const workerName = /^[a-z0-9][a-z0-9_-]{0,62}$/i;
export function verifyCurrentDeployment(envelope, deployment, version) {
  if (!uuid.test(deployment ?? '') || !uuid.test(version ?? '') || envelope?.success !== true ||
      !Array.isArray(envelope.result?.deployments) || !envelope.result.deployments.length) throw Error('invalid deployment response');
  const current = envelope.result.deployments[0];
  if (current?.id !== deployment || current.strategy !== 'percentage' || !Array.isArray(current.versions) ||
      current.versions.length !== 1 || current.versions[0].version_id !== version || current.versions[0].percentage !== 100) throw Error('active deployment mismatch');
  return { deploymentIdSha256: digest(deployment), versionIdSha256: digest(version), trafficPercent: 100 };
}

export async function checkDeployments({ account, token, selections, fetchPage = fetch }) {
  if (!/^[0-9a-f]{32}$/i.test(account ?? '') || !token || !Array.isArray(selections) || selections.length !== 2 ||
      new Set(selections.map(x => x.worker)).size !== 2 ||
      !selections.every(x => workerName.test(x.worker ?? '') && uuid.test(x.deployment ?? '') && uuid.test(x.version ?? ''))) throw Error('invalid inputs');
  const results = [];
  for (const selection of selections) {
    const url = `https://api.cloudflare.com/client/v4/accounts/${account}/workers/scripts/${selection.worker}/deployments`;
    const response = await fetchPage(url, { headers: { authorization: `Bearer ${token}`, accept: 'application/json' }, redirect: 'error', signal: AbortSignal.timeout(30000) });
    if (!response.ok || !response.body || Number(response.headers.get('content-length') ?? 0) > 2 * 1024 * 1024) throw Error('deployment retrieval failed');
    const chunks = []; let size = 0;
    for await (const chunk of response.body) { size += chunk.byteLength; if (size > 2 * 1024 * 1024) throw Error('deployment response too large'); chunks.push(chunk); }
    results.push({ worker: selection.worker, ...verifyCurrentDeployment(JSON.parse(Buffer.concat(chunks, size)), selection.deployment, selection.version) });
  }
  return { result: 'observed', deployments: results,
    scope: 'provider-reported current deployment and traffic split only; modules, effective bindings, assets, route propagation and namespace history require separate evidence' };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const env = process.env, bytes = await readFile(env.MAPI_HYDRA_CANDIDATE_MANIFEST), manifest = JSON.parse(bytes);
    assertMatchingCandidate(manifest, manifest);
    const result = await checkDeployments({ account: env.CLOUDFLARE_ACCOUNT_ID, token: env.CLOUDFLARE_API_TOKEN, selections: [
      { worker: env.MAPI_HYDRA_APP_WORKER, version: env.MAPI_HYDRA_APP_VERSION, deployment: env.MAPI_HYDRA_APP_DEPLOYMENT },
      { worker: env.MAPI_HYDRA_ISSUER_WORKER, version: env.MAPI_HYDRA_ISSUER_VERSION, deployment: env.MAPI_HYDRA_ISSUER_DEPLOYMENT },
    ] });
    console.log(JSON.stringify({ ...result, candidateManifestSha256: digest(bytes) }));
  } catch { console.error('Hydra deployment check failed; response details suppressed.'); process.exitCode = 1; }
}

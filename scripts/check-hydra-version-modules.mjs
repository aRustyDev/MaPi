// Read-only check of exact Worker-version modules. Never log API bodies: they
// can contain source, bindings, account metadata, and other sensitive data.
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { verifyVersionModules } from './hydra-version-modules.mjs';
import { assertMatchingCandidate } from '../src/workers/hydra-issuer/candidate-manifest.mjs';

const maxResponseBytes = 110 * 1024 * 1024;
let stage = 'configuration';
try {
  const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account, MAPI_HYDRA_CANDIDATE_MANIFEST: path,
    MAPI_HYDRA_APP_WORKER: app, MAPI_HYDRA_ISSUER_WORKER: issuer,
    MAPI_HYDRA_APP_VERSION: appVersion, MAPI_HYDRA_ISSUER_VERSION: issuerVersion } = process.env;
  if (!token || !/^[0-9a-f]{32}$/i.test(account ?? '') || !path ||
      ![app, issuer].every(name => /^[a-z0-9][a-z0-9_-]{0,62}$/i.test(name ?? '')) || app === issuer ||
      ![appVersion, issuerVersion].every(id => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id ?? ''))) throw new Error('invalid inputs');
  const manifestBytes = await readFile(path), manifest = JSON.parse(manifestBytes);
  assertMatchingCandidate(manifest, manifest);
  const results = [];
  for (const [label, worker, version] of [['issuer', issuer, issuerVersion], ['app', app, appVersion]]) {
    stage = `${label} version retrieval`;
    const url = `https://api.cloudflare.com/client/v4/accounts/${account}/workers/workers/${worker}/versions/${version}?include=modules`;
    const response = await fetch(url, { headers: { authorization: `Bearer ${token}`, accept: 'application/json' }, redirect: 'error', signal: AbortSignal.timeout(120000) });
    if (!response.ok || !response.body || Number(response.headers.get('content-length') ?? 0) > maxResponseBytes) throw new Error('version retrieval failed');
    const chunks = []; let total = 0;
    for await (const chunk of response.body) {
      total += chunk.byteLength;
      if (total > maxResponseBytes) throw new Error('version response too large');
      chunks.push(chunk);
    }
    stage = `${label} module comparison`;
    const envelope = JSON.parse(Buffer.concat(chunks, total));
    results.push(verifyVersionModules(manifest, label, version, envelope));
  }
  console.log(JSON.stringify({ result: 'passed', candidateManifestSha256: createHash('sha256').update(manifestBytes).digest('hex'), versions: results,
    scope: 'module bytes, types, entrypoints and compatibility date only; deployment, binding, asset, propagation and namespace provenance not verified' }));
} catch {
  console.error(`Hydra version module check failed during ${stage}; response details suppressed.`);
  process.exitCode = 1;
}

// Read provider version metadata and account inventory without logging bodies.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { expectedBindings, verifyVersionBindings, verifyBindingInventory } from './hydra-version-bindings.mjs';
import { inventoryNamespaces } from './check-hydra-namespace-inventory.mjs';

let stage = 'configuration';
try {
  const env = process.env, pair = env.MAPI_HYDRA_TEST_PAIR_DIR, manifestPath = env.MAPI_HYDRA_CANDIDATE_MANIFEST;
  const manifestBytes = await readFile(manifestPath), manifest = JSON.parse(manifestBytes);
  const appPath = resolve(pair, 'src/workers/hydra-issuer/wrangler.app-isolated.jsonc');
  const issuerPath = resolve(pair, 'src/workers/hydra-issuer/wrangler.jsonc');
  const appBytes = await readFile(appPath), issuerBytes = await readFile(issuerPath);
  const targets = expectedBindings(manifest, appBytes, issuerBytes, env.CLOUDFLARE_ACCOUNT_ID, {
    ISSUER: env.MAPI_HYDRA_ISSUER_NAMESPACE_ID, NEXTGEN_APPLICATION: env.MAPI_HYDRA_APP_NAMESPACE_ID,
    PROJECT_REGISTRY: env.MAPI_HYDRA_REGISTRY_NAMESPACE_ID,
  });
  if (!env.CLOUDFLARE_API_TOKEN) throw Error('missing credentials');
  const outputs = [];
  for (const [label, version] of [['app', env.MAPI_HYDRA_APP_VERSION], ['issuer', env.MAPI_HYDRA_ISSUER_VERSION]]) {
    stage = `${label} version`;
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(version ?? '')) throw Error('invalid version');
    const url = `https://api.cloudflare.com/client/v4/accounts/${env.CLOUDFLARE_ACCOUNT_ID}/workers/workers/${targets[label].worker}/versions/${version}`;
    const response = await fetch(url, { headers: { authorization: `Bearer ${env.CLOUDFLARE_API_TOKEN}`, accept: 'application/json' }, redirect: 'error', signal: AbortSignal.timeout(30000) });
    if (!response.ok || !response.body || Number(response.headers.get('content-length') ?? 0) > 2 * 1024 * 1024) throw Error('version retrieval failed');
    const chunks = []; let size = 0;
    for await (const chunk of response.body) { size += chunk.byteLength; if (size > 2 * 1024 * 1024) throw Error('version too large'); chunks.push(chunk); }
    const match = verifyVersionBindings(manifest, targets[label], version, JSON.parse(Buffer.concat(chunks, size)));
    stage = `${label} namespace inventory`;
    const inventory = await inventoryNamespaces({ account: env.CLOUDFLARE_ACCOUNT_ID, token: env.CLOUDFLARE_API_TOKEN, worker: targets[label].worker });
    match.sqliteNamespaces = verifyBindingInventory(targets[label], inventory); outputs.push(match);
  }
  stage = 'final local inputs';
  const digest = bytes => createHash('sha256').update(bytes).digest('hex');
  if (digest(await readFile(manifestPath)) !== digest(manifestBytes) || digest(await readFile(appPath)) !== digest(appBytes) || digest(await readFile(issuerPath)) !== digest(issuerBytes)) throw Error('candidate changed');
  console.log(JSON.stringify({ result: 'passed', candidateManifestSha256: digest(manifestBytes), versions: outputs,
    scope: 'selected version bindings and current SQLite namespace inventory only; secret values, module bytes, active deployment, asset content, propagation and namespace history require separate evidence' }));
} catch { console.error(`Hydra version binding check failed during ${stage}; response details suppressed.`); process.exitCode = 1; }

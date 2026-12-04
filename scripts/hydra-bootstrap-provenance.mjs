import { createHash } from 'node:crypto';
import { verifyVersionBindings, verifyBindingInventory } from './hydra-version-bindings.mjs';
import { verifyVersionModules } from './hydra-version-modules.mjs';
import { verifyCurrentDeployment } from './check-hydra-live-deployments.mjs';
import { inventoryNamespaces } from './check-hydra-namespace-inventory.mjs';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');

// The no-bundle receipt and original config both bind this check to the
// reviewed candidate. Secret values and API response bodies are never logged.
export function bootstrapTarget(manifest, receipt, configBytes, originalBytes, pair, identity) {
  if (digest(configBytes) !== receipt.configs?.['app-bootstrap'] || digest(originalBytes) !== manifest.artifacts?.['Bootstrap config']) throw Error('config digest mismatch');
  const config = JSON.parse(configBytes), expected = JSON.parse(originalBytes);
  expected.main = `${pair}/bundle-app-bootstrap/app.js`;
  expected.no_bundle = true;
  expected.assets.directory = `${pair}/worker/assets`;
  expected.env.staging.assets.directory = `${pair}/worker/assets`;
  if (JSON.stringify(config) !== JSON.stringify(expected)) throw Error('bootstrap config differs from candidate');
  const stage = config.env.staging;
  if (config.account_id !== identity.account || stage.name !== identity.worker ||
      stage.vars.MAPI_APP_ORIGIN !== manifest.inputs.qualificationOrigin || stage.vars.MAPI_HYDRA_ENABLED !== '0' ||
      stage.workers_dev !== true || stage.services !== undefined) throw Error('bootstrap target mismatch');
  return stage;
}

export async function checkBootstrap({ manifest, stage, identity, token, fetchPage = fetch }) {
  const { account, worker, version, deployment } = identity;
  if (!token || !/^[0-9a-f]{32}$/i.test(account ?? '') || !/^[a-z0-9][a-z0-9_-]{0,62}$/i.test(worker ?? '')) throw Error('invalid credentials or target');
  const headers = { authorization: `Bearer ${token}`, accept: 'application/json' };
  const get = async (url, max, timeout = 30000) => {
    const r = await fetchPage(url, { headers, redirect: 'error', signal: AbortSignal.timeout(timeout) });
    if (!r.ok || !r.body || Number(r.headers.get('content-length') ?? 0) > max) throw Error('provider response failed');
    const chunks = []; let size = 0;
    for await (const chunk of r.body) { size += chunk.byteLength; if (size > max) throw Error('provider response too large'); chunks.push(chunk); }
    return JSON.parse(Buffer.concat(chunks, size));
  };
  const base = `https://api.cloudflare.com/client/v4/accounts/${account}/workers`;
  const active = verifyCurrentDeployment(await get(`${base}/scripts/${worker}/deployments`, 2 * 1024 * 1024), deployment, version);
  const url = `${base}/workers/${worker}/versions/${version}`;
  const metadata = await get(url, 2 * 1024 * 1024), bindings = new Map();
  for (const [name, text] of Object.entries(stage.vars)) bindings.set(name, { type: 'plain_text', text });
  for (const name of stage.secrets.required) bindings.set(name, { type: 'secret_text' });
  for (const entry of stage.durable_objects.bindings) {
    const found = metadata.result?.bindings?.find(x => x.name === entry.name);
    if (!/^[0-9a-f]{32}$/i.test(found?.namespace_id ?? '')) throw Error('invalid namespace');
    bindings.set(entry.name, { type: 'durable_object_namespace', class_name: entry.class_name, namespace_id: found.namespace_id });
  }
  bindings.set(stage.assets.binding, { type: 'assets' });
  const target = { worker, bindings };
  const verifiedBindings = verifyVersionBindings(manifest, target, version, metadata);
  const inventory = await inventoryNamespaces({ account, worker, token, fetchPage });
  verifiedBindings.sqliteNamespaces = verifyBindingInventory(target, inventory);
  const modules = verifyVersionModules(manifest, 'app', version, await get(`${url}?include=modules`, 110 * 1024 * 1024, 120000));
  return { active, bindings: verifiedBindings, modules };
}

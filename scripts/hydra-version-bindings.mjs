import { createHash } from 'node:crypto';
import { assertMatchingCandidate } from '../src/workers/hydra-issuer/candidate-manifest.mjs';

const hash = value => createHash('sha256').update(value).digest('hex');
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const namespaceId = /^[0-9a-f]{32}$/i;
const workerName = /^[a-z0-9][a-z0-9_-]{0,62}$/i;

// The selected configs are authenticated by their candidate manifest before
// constructing expectations. Provider secret values are deliberately ignored.
export function expectedBindings(manifest, appBytes, issuerBytes, account, namespaceIds) {
  assertMatchingCandidate(manifest, manifest);
  if (hash(appBytes) !== manifest.artifacts['App config'] || hash(issuerBytes) !== manifest.artifacts['Issuer config']) throw Error('candidate config mismatch');
  const appConfig = JSON.parse(appBytes), issuerConfig = JSON.parse(issuerBytes);
  const app = appConfig.env?.staging, issuer = issuerConfig.env?.staging;
  if (!/^[0-9a-f]{32}$/i.test(account ?? '') || appConfig.account_id !== account || issuerConfig.account_id !== account ||
      !workerName.test(app?.name ?? '') || !workerName.test(issuer?.name ?? '') || app.name === issuer.name || app.vars?.MAPI_APP_ORIGIN !== manifest.inputs.qualificationOrigin ||
      appConfig.compatibility_date !== manifest.toolchain.compatibilityDate || issuerConfig.compatibility_date !== manifest.toolchain.compatibilityDate) throw Error('candidate target mismatch');
  if (!namespaceIds || Object.keys(namespaceIds).length !== 3 ||
      !['ISSUER', 'NEXTGEN_APPLICATION', 'PROJECT_REGISTRY'].every(key => namespaceId.test(namespaceIds[key] ?? '')) ||
      new Set(Object.values(namespaceIds)).size !== 3) throw Error('invalid namespace identities');
  const make = (config, label) => {
    const expected = new Map();
    const add = (name, value) => { if (!name || expected.has(name)) throw Error('duplicate candidate binding'); expected.set(name, value); };
    for (const [name, text] of Object.entries(config.vars ?? {})) add(name, { type: 'plain_text', text });
    for (const name of config.secrets?.required ?? []) add(name, { type: 'secret_text' });
    for (const service of config.services ?? []) add(service.binding, { type: 'service', service: service.service, entrypoint: service.entrypoint });
    for (const binding of config.durable_objects?.bindings ?? []) add(binding.name, { type: 'durable_object_namespace', class_name: binding.class_name, namespace_id: namespaceIds[binding.name] });
    if (config.assets?.binding) add(config.assets.binding, { type: 'assets' });
    if ((label === 'issuer' && (!expected.has('ISSUER') || expected.has('NEXTGEN_APPLICATION'))) ||
        (label === 'app' && (!expected.has('NEXTGEN_APPLICATION') || !expected.has('PROJECT_REGISTRY') || expected.has('ISSUER')))) throw Error('unexpected candidate DO bindings');
    return expected;
  };
  return { app: { worker: app.name, bindings: make(app, 'app') }, issuer: { worker: issuer.name, bindings: make(issuer, 'issuer') } };
}

export function verifyVersionBindings(manifest, target, versionId, envelope) {
  if (!uuid.test(versionId ?? '') || envelope?.success !== true || envelope.result?.id !== versionId ||
      envelope.result.compatibility_date !== manifest.toolchain.compatibilityDate || !Array.isArray(envelope.result.bindings)) throw Error('invalid version response');
  const actual = new Map();
  for (const entry of envelope.result.bindings) {
    if (!entry || typeof entry.name !== 'string' || actual.has(entry.name)) throw Error('invalid version bindings');
    actual.set(entry.name, entry);
  }
  if (actual.size !== target.bindings.size) throw Error('binding set mismatch');
  const namespaceHashes = {};
  for (const [name, expected] of target.bindings) {
    const entry = actual.get(name);
    if (!entry || entry.type !== expected.type || Object.entries(expected).some(([key, value]) => key !== 'type' && entry[key] !== value)) throw Error('binding mismatch');
    // Cloudflare can report the default service environment as "production"
    // even when the config names the complete staging Worker explicitly.
    // This is the default environment of that exact named Worker, not a
    // substitute for matching the service name and entrypoint above.
    if (entry.type === 'service' && entry.environment != null && entry.environment !== 'production') throw Error('unexpected service environment');
    if (entry.type === 'durable_object_namespace') {
      if ((entry.script_name != null && entry.script_name !== target.worker) || entry.environment != null || entry.dispatch_namespace != null) throw Error('unexpected namespace target');
      namespaceHashes[name] = hash(entry.namespace_id);
    }
  }
  return { worker: target.worker, versionIdSha256: hash(versionId), bindingCount: actual.size, namespaceIdSha256: namespaceHashes };
}

// Namespaces must also occur in the provider's current account inventory,
// with the expected owner, class and SQLite backend. This is not history proof.
export function verifyBindingInventory(target, inventory) {
  if (inventory?.result !== 'observed' || inventory.workerName !== target.worker || !Array.isArray(inventory.matchingNamespaces)) throw Error('invalid namespace inventory');
  const expected = [...target.bindings.values()].filter(x => x.type === 'durable_object_namespace')
    .map(x => ({ namespaceIdSha256: hash(x.namespace_id), className: x.class_name, sqlite: true }))
    .sort((a, b) => a.namespaceIdSha256.localeCompare(b.namespaceIdSha256));
  const observed = [...inventory.matchingNamespaces].sort((a, b) => a.namespaceIdSha256.localeCompare(b.namespaceIdSha256));
  if (JSON.stringify(observed) !== JSON.stringify(expected)) throw Error('namespace inventory mismatch');
  return expected.length;
}

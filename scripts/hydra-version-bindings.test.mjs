import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { expectedBindings, verifyVersionBindings, verifyBindingInventory } from './hydra-version-bindings.mjs';

import { createHash } from 'node:crypto';
const requireHash = value => createHash('sha256').update(value).digest('hex');
const manifest = JSON.parse(await readFile('docs/src/reports/hydra-staging-review-candidate.json'));
const account = 'a'.repeat(32), date = manifest.toolchain.compatibilityDate;
const appBytes = Buffer.from(JSON.stringify({ account_id: account, compatibility_date: date, env: { staging: {
  name: 'app-staging', vars: { MAPI_APP_ORIGIN: manifest.inputs.qualificationOrigin, MAPI_HYDRA_ENABLED: '1' },
  secrets: { required: ['MAPI_MASTER_KEY', 'MAPI_OPERATOR_TOKEN'] },
  services: [{ binding: 'HYDRA_ISSUER_WORKER', service: 'issuer-staging', entrypoint: 'HydraIssuer' }],
  durable_objects: { bindings: [{ name: 'NEXTGEN_APPLICATION', class_name: 'NextgenApplication' }, { name: 'PROJECT_REGISTRY', class_name: 'ProjectRegistry' }] },
  assets: { binding: 'ASSETS' },
} } }));
const issuerBytes = Buffer.from(JSON.stringify({ account_id: account, compatibility_date: date, env: { staging: {
  name: 'issuer-staging', vars: { MAPI_HYDRA_CANDIDATE_ENABLED: '1', MAPI_HYDRA_NEW_ISOLATED_NAMESPACE: '1' },
  secrets: { required: ['HYDRA_SYSTEM_SECRET', 'HYDRA_COOKIE_SECRET'] },
  services: [{ binding: 'HYDRA_SESSION_AUTHORITY', service: 'app-staging', entrypoint: 'HydraSessionAuthority' }],
  durable_objects: { bindings: [{ name: 'ISSUER', class_name: 'Issuer' }] },
} } }));
manifest.artifacts['App config'] = requireHash(appBytes);
manifest.artifacts['Issuer config'] = requireHash(issuerBytes);
const ids = { ISSUER: '1'.repeat(32), NEXTGEN_APPLICATION: '2'.repeat(32), PROJECT_REGISTRY: '3'.repeat(32) };
const version = '22222222-3333-4444-8888-555555555555';
const expected = () => expectedBindings(manifest, appBytes, issuerBytes, account, ids);
const response = target => ({ success: true, result: { id: version, compatibility_date: manifest.toolchain.compatibilityDate,
  bindings: [...target.bindings].map(([name, value]) => ({ name, ...value, ...(value.type === 'secret_text' ? { text: 'synthetic-secret' } : {}) })) } });
const inventory = target => ({ result: 'observed', workerName: target.worker, matchingNamespaces: [...target.bindings.values()]
  .filter(x => x.type === 'durable_object_namespace').map(x => ({ namespaceIdSha256: requireHash(x.namespace_id), className: x.class_name, sqlite: true })) });

test('matches selected candidate configs, version bindings, and SQLite namespace inventory', () => {
  for (const target of Object.values(expected())) {
    const result = verifyVersionBindings(manifest, target, version, response(target));
    assert.equal(result.bindingCount, target.bindings.size);
    assert.equal(verifyBindingInventory(target, inventory(target)), Object.keys(result.namespaceIdSha256).length);
    assert.doesNotMatch(JSON.stringify(result), /synthetic-secret|11111111111111111111111111111111/);
    const normalized = response(target);
    for (const binding of normalized.result.bindings.filter(x => x.type === 'service')) binding.environment = 'production';
    assert.equal(verifyVersionBindings(manifest, target, version, normalized).bindingCount, target.bindings.size);
  }
});

test('rejects changed config, account and overlapping namespace IDs', () => {
  assert.throws(() => expectedBindings(manifest, Buffer.from('{}'), issuerBytes, account, ids), /config mismatch/);
  assert.throws(() => expectedBindings(manifest, appBytes, issuerBytes, 'b'.repeat(32), ids), /target mismatch/);
  assert.throws(() => expectedBindings(manifest, appBytes, issuerBytes, account, { ...ids, PROJECT_REGISTRY: ids.ISSUER }), /namespace identities/);
  const badApp = JSON.parse(appBytes); badApp.env.staging.name = '../foreign';
  const bytes = Buffer.from(JSON.stringify(badApp)), candidate = structuredClone(manifest); candidate.artifacts['App config'] = requireHash(bytes);
  assert.throws(() => expectedBindings(candidate, bytes, issuerBytes, account, ids), /target mismatch/);
});

test('fails closed for changed version, service, variables, secrets, namespace or unexpected bindings', () => {
  const target = expected().issuer;
  for (const change of [
    r => { r.result.id = '11111111-3333-4444-8888-555555555555'; },
    r => { r.result.bindings.find(x => x.name === 'HYDRA_SESSION_AUTHORITY').service = 'foreign'; },
    r => { r.result.bindings.find(x => x.name === 'HYDRA_SESSION_AUTHORITY').entrypoint = 'wrong'; },
    r => { r.result.bindings.find(x => x.name === 'HYDRA_SESSION_AUTHORITY').environment = 'staging'; },
    r => { r.result.bindings.find(x => x.name === 'HYDRA_SESSION_AUTHORITY').environment = ''; },
    r => { r.result.bindings.find(x => x.name === 'MAPI_HYDRA_CANDIDATE_ENABLED').text = '0'; },
    r => { r.result.bindings.find(x => x.name === 'HYDRA_SYSTEM_SECRET').type = 'plain_text'; },
    r => { r.result.bindings.find(x => x.name === 'ISSUER').namespace_id = 'f'.repeat(32); },
    r => { r.result.bindings.find(x => x.name === 'ISSUER').script_name = 'foreign'; },
    r => { r.result.bindings.push({ name: 'EXTRA', type: 'service', service: 'foreign' }); },
    r => { r.result.bindings.push(structuredClone(r.result.bindings[0])); },
  ]) { const r = response(target); change(r); assert.throws(() => verifyVersionBindings(manifest, target, version, r)); }
  const wrong = inventory(target); wrong.matchingNamespaces[0].sqlite = false;
  assert.throws(() => verifyBindingInventory(target, wrong), /inventory mismatch/);
});

test('CLI rejects missing inputs without printing credentials', () => {
  const result = spawnSync(process.execPath, ['scripts/check-hydra-version-bindings.mjs'], {
    env: { PATH: process.env.PATH, CLOUDFLARE_API_TOKEN: 'synthetic-secret-do-not-print' }, encoding: 'utf8', timeout: 10000,
  });
  assert.equal(result.status, 1);
  assert.doesNotMatch(result.stdout + result.stderr, /synthetic-secret-do-not-print/);
});

test('CLI compares both versions and namespaces and suppresses mismatched provider data', async () => {
  const dir = await mkdtemp(resolve(tmpdir(), 'hydra-binding-check-'));
  try {
    const configDir = resolve(dir, 'src/workers/hydra-issuer'); await mkdir(configDir, { recursive: true });
    await writeFile(resolve(configDir, 'wrangler.app-isolated.jsonc'), appBytes);
    await writeFile(resolve(configDir, 'wrangler.jsonc'), issuerBytes);
    const manifestPath = resolve(dir, 'candidate.json'), responsesPath = resolve(dir, 'responses.json'), mockPath = resolve(dir, 'mock.mjs');
    await writeFile(manifestPath, JSON.stringify(manifest));
    const targets = expected();
    const inventoryData = { success: true, result: [
      { id: ids.ISSUER, class: 'Issuer', script: targets.issuer.worker, use_sqlite: true },
      { id: ids.NEXTGEN_APPLICATION, class: 'NextgenApplication', script: targets.app.worker, use_sqlite: true },
      { id: ids.PROJECT_REGISTRY, class: 'ProjectRegistry', script: targets.app.worker, use_sqlite: true },
    ], result_info: { page: 1, per_page: 100, count: 3, total_count: 3 } };
    await writeFile(responsesPath, JSON.stringify({ app: response(targets.app), issuer: response(targets.issuer), inventory: inventoryData }));
    await writeFile(mockPath, `import {readFileSync} from 'node:fs';\nconst data=JSON.parse(readFileSync(process.env.TEST_RESPONSES));\nglobalThis.fetch=async(url,options)=>{\n if(options.headers.authorization!=='Bearer synthetic-secret-do-not-print'||options.redirect!=='error'||!String(url).startsWith('https://api.cloudflare.com/client/v4/accounts/'))throw Error('bad request');\n let value=String(url).includes('/durable_objects/namespaces')?structuredClone(data.inventory):String(url).includes('/app-staging/')?structuredClone(data.app):structuredClone(data.issuer);\n if(process.env.TEST_MISMATCH==='1'&&String(url).includes('/issuer-staging/'))value.result.bindings[0].type='wrong';\n return new Response(JSON.stringify(value));\n};\n`);
    const env = { PATH: process.env.PATH, NODE_OPTIONS: `--import=${mockPath}`, TEST_RESPONSES: responsesPath,
      CLOUDFLARE_API_TOKEN: 'synthetic-secret-do-not-print', CLOUDFLARE_ACCOUNT_ID: account,
      MAPI_HYDRA_CANDIDATE_MANIFEST: manifestPath, MAPI_HYDRA_TEST_PAIR_DIR: dir,
      MAPI_HYDRA_APP_VERSION: version, MAPI_HYDRA_ISSUER_VERSION: version,
      MAPI_HYDRA_ISSUER_NAMESPACE_ID: ids.ISSUER, MAPI_HYDRA_APP_NAMESPACE_ID: ids.NEXTGEN_APPLICATION,
      MAPI_HYDRA_REGISTRY_NAMESPACE_ID: ids.PROJECT_REGISTRY };
    const run = extra => spawnSync(process.execPath, ['scripts/check-hydra-version-bindings.mjs'], { env: { ...env, ...extra }, encoding: 'utf8', timeout: 10000 });
    const good = run({}); assert.equal(good.status, 0, good.stderr); assert.equal(JSON.parse(good.stdout).versions.length, 2);
    const bad = run({ TEST_MISMATCH: '1' }); assert.equal(bad.status, 1); assert.match(bad.stderr, /issuer version/);
    assert.doesNotMatch(good.stdout + good.stderr + bad.stdout + bad.stderr, /synthetic-secret/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

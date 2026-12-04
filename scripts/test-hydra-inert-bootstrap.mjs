// Local experiment only. No remote resources are created or modified.
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { loadPrebuiltFixture } from './hydra-prebuilt-fixture.mjs';

const digest = data => createHash('sha256').update(data).digest('hex');
const pair = process.env.MAPI_HYDRA_PREBUILT_PAIR, manifestPath = process.env.MAPI_HYDRA_CANDIDATE_MANIFEST;
const dir = await mkdtemp(resolve(tmpdir(), 'hydra-inert-bootstrap-'));
const inertPath = resolve('scripts/hydra-inert-issuer-bootstrap.mjs');
let mf;
try {
  const loaded = await loadPrebuiltFixture(pair, manifestPath, dir);
  const inert = await readFile(inertPath), inertHash = digest(inert), testHash = digest(await readFile('scripts/test-hydra-inert-bootstrap.mjs'));
  const probePath = resolve('scripts/hydra-inert-bootstrap-probe.mjs'), probeHash = digest(await readFile(probePath));
  const configDir = resolve(pair, 'src/workers/hydra-issuer');
  const [app, issuer, bootstrap] = await Promise.all(['wrangler.app-isolated.jsonc', 'wrangler.jsonc', 'wrangler.app-bootstrap.jsonc']
    .map(async name => JSON.parse(await readFile(resolve(configDir, name)))));
  assert.equal(digest(await readFile(resolve(configDir, 'wrangler.app-bootstrap.jsonc'))), loaded.manifest.artifacts['Bootstrap config']);
  assert.deepEqual(loaded.manifest.packages.app.modules, loaded.manifest.packages['app-bootstrap'].modules);
  const a = app.env.staging, i = issuer.env.staging, b = bootstrap.env.staging;
  assert.equal(b.vars.MAPI_HYDRA_ENABLED, '0'); assert.equal(b.services, undefined);
  assert.equal(i.vars.MAPI_HYDRA_CANDIDATE_ENABLED, '1'); assert.equal(i.vars.MAPI_HYDRA_NEW_ISOLATED_NAMESPACE, '1');
  assert.deepEqual(i.migrations, [{ tag: 'v1', new_sqlite_classes: ['Issuer'] }]);
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 4096, privateKeyEncoding: { type: 'pkcs1', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
  const operator = randomUUID(), origin = 'https://issuer-a.example';
  const sqlite = className => ({ className, useSQLite: true });
  const names = items => Object.fromEntries(items.map(({ name, class_name }) => [name, sqlite(class_name)]));
  const services = (items = []) => Object.fromEntries(items.map(({ binding, service, entrypoint }) => [binding, { name: service, entrypoint }]));
  const modules = label => ({ modulesRoot: dir, modules: [{ type: 'ESModule', path: loaded.scripts[label] }, ...loaded.modules[label]] });
  const persistence = resolve(dir, 'state');
  async function start(inertStage) {
    const options = convertV4MiniflareOptions({ resourcePersistencePath: persistence, unsafeInspectDurableObjects: true, workers: [
      { name: a.name, compatibilityDate: app.compatibility_date, ...modules('app'), durableObjects: names(a.durable_objects.bindings),
        serviceBindings: services(inertStage ? b.services : a.services), bindings: { ...(inertStage ? b.vars : a.vars), MAPI_APP_ORIGIN: origin,
          MAPI_LOCAL_TEST: '1', MAPI_OPERATOR_TOKEN: operator, MAPI_MASTER_KEY: Buffer.from(JSON.stringify({ id: 'master-key.pem', pem: privateKey })).toString('base64') } },
      { name: i.name, compatibilityDate: issuer.compatibility_date,
        ...(inertStage ? { modules: [{ type: 'ESModule', path: inertPath, contents: inert }] } : modules('issuer')),
        durableObjects: names(i.durable_objects.bindings), serviceBindings: inertStage ? {} : services(i.services),
        bindings: inertStage ? {} : { ...i.vars, HYDRA_SYSTEM_SECRET: 'fixture-system-secret-0123456789abcdef', HYDRA_COOKIE_SECRET: 'fixture-cookie-secret-0123456789abcdef' } },
      ...(inertStage ? [{ name: 'inert-probe', compatibilityDate: issuer.compatibility_date,
        modules: [{ type: 'ESModule', path: probePath }],
        durableObjects: { ISSUER: { className: 'Issuer', scriptName: i.name, useSQLite: true } } }] : []),
    ] });
    mf = new Miniflare(options); await mf.getWorker(a.name); await mf.getWorker(i.name);
  }
  async function stop() { if (mf) { const current = mf; mf = undefined; await current.dispose(); } }
  async function tables(name) {
    const storage = await mf.unsafeGetDurableObjectStorage(i.name, 'Issuer', { name });
    return storage.exec("SELECT name FROM sqlite_schema WHERE type = 'table' AND name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*' AND name != '__miniflare_do_name' ORDER BY name");
  }
  await start(true);
  const init = await mf.dispatchFetch(`${origin}/_mapi/admin/init`, { method: 'POST', headers: { authorization: `Bearer ${operator}`, 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Synthetic inert bootstrap' }) });
  assert.equal(init.status, 200); const projectId = (await init.json()).projectId; assert.ok(projectId);
  const issuerURL = `${origin}/oauth/${projectId}`;
  assert.equal((await (await mf.getWorker(i.name)).fetch(`${origin}/`)).status, 404);
  const probe = await (await mf.getWorker('inert-probe')).fetch(`https://probe.example/?issuer=${encodeURIComponent(issuerURL)}`);
  assert.deepEqual(await probe.json(), { status: 503, discovery: true, close: true });
  assert.deepEqual(await tables(issuerURL), [], 'inert bootstrap wrote issuer tables');
  await stop(); await start(true);
  assert.deepEqual(await tables(issuerURL), [], 'inert bootstrap wrote issuer tables across restart');
  await stop(); await start(false);
  assert.equal((await mf.dispatchFetch(`${issuerURL}/jwks`)).status, 200);
  const storage = await mf.unsafeGetDurableObjectStorage(i.name, 'Issuer', { name: issuerURL });
  assert.equal((await storage.exec('SELECT state FROM mapi_mint_settlement_barrier WHERE id = 1'))[0]?.state, 'ready');
  await stop(); await loaded.checkFinal();
  assert.equal(digest(await readFile(inertPath)), inertHash); assert.equal(digest(await readFile(probePath)), probeHash); assert.equal(digest(await readFile('scripts/test-hydra-inert-bootstrap.mjs')), testHash);
  console.log(JSON.stringify({ result: 'passed', candidateManifestSha256: loaded.manifestHash, inertModuleSha256: inertHash, probeSha256: probeHash, testSha256: testHash,
    directFetch: 503, absentRpcRejected: true, inertTables: 0, finalBarrier: 'ready',
    scope: 'local workerd only; no provider namespace, deployment history, authority or independent review established' }));
} finally { if (mf) await mf.dispose(); await rm(dir, { recursive: true, force: true }); }

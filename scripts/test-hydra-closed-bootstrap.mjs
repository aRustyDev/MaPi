// Local-only experiment using the retained release modules and disposable
// storage. It does not provision a hosted namespace or prove event drain.
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { loadPrebuiltFixture } from './hydra-prebuilt-fixture.mjs';

const pair = process.env.MAPI_HYDRA_PREBUILT_PAIR, manifestPath = process.env.MAPI_HYDRA_CANDIDATE_MANIFEST;
const dir = await mkdtemp(resolve(tmpdir(), 'hydra-closed-bootstrap-'));
let mf;
try {
  const loaded = await loadPrebuiltFixture(pair, manifestPath, dir);
  const digest = data => createHash('sha256').update(data).digest('hex');
  const scriptHash = digest(await readFile('scripts/test-hydra-closed-bootstrap.mjs'));
  const configDir = resolve(pair, 'src/workers/hydra-issuer');
  const [app, issuer, bootstrap] = await Promise.all(['wrangler.app-isolated.jsonc', 'wrangler.jsonc', 'wrangler.app-bootstrap.jsonc']
    .map(async name => JSON.parse(await readFile(resolve(configDir, name)))));
  assert.equal(digest(await readFile(resolve(configDir, 'wrangler.app-bootstrap.jsonc'))), loaded.manifest.artifacts['Bootstrap config']);
  assert.deepEqual(loaded.manifest.packages.app.modules, loaded.manifest.packages['app-bootstrap'].modules, 'bootstrap app module differs');
  const a = app.env.staging, i = issuer.env.staging, b = bootstrap.env.staging;
  assert.equal(a.name, b.name); assert.equal(b.vars.MAPI_HYDRA_ENABLED, '0');
  assert.equal(b.services, undefined); assert.equal(i.vars.MAPI_HYDRA_NEW_ISOLATED_NAMESPACE, '1');
  assert.deepEqual(b.durable_objects, a.durable_objects); assert.deepEqual(b.migrations, a.migrations);
  assert.deepEqual(a.services, [{ binding: 'HYDRA_ISSUER_WORKER', service: i.name, entrypoint: 'HydraIssuer' }]);
  assert.deepEqual(i.services, [{ binding: 'HYDRA_SESSION_AUTHORITY', service: a.name, entrypoint: 'HydraSessionAuthority' }]);
  assert.equal(a.vars.MAPI_APP_ORIGIN, loaded.manifest.inputs.qualificationOrigin);
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 4096, privateKeyEncoding: { type: 'pkcs1', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
  const operator = randomUUID(), origin = 'https://issuer-a.example';
  const sqlite = className => ({ className, useSQLite: true });
  const names = (items) => Object.fromEntries(items.map(({ name, class_name }) => [name, sqlite(class_name)]));
  const services = (items = []) => Object.fromEntries(items.map(({ binding, service, entrypoint }) => [binding, { name: service, entrypoint }]));
  const modules = label => ({ modulesRoot: dir, modules: [{ type: 'ESModule', path: loaded.scripts[label] }, ...loaded.modules[label]] });
  const options = (persist, closed) => convertV4MiniflareOptions({ resourcePersistencePath: persist, unsafeInspectDurableObjects: true, workers: [
    { name: a.name, compatibilityDate: app.compatibility_date, ...modules('app'), durableObjects: names(a.durable_objects.bindings),
      serviceBindings: services(closed ? b.services : a.services),
      bindings: { ...(closed ? b.vars : a.vars), MAPI_APP_ORIGIN: origin, MAPI_LOCAL_TEST: '1', MAPI_OPERATOR_TOKEN: operator,
        MAPI_MASTER_KEY: Buffer.from(JSON.stringify({ id: 'master-key.pem', pem: privateKey })).toString('base64') } },
    { name: i.name, compatibilityDate: issuer.compatibility_date, ...modules('issuer'), durableObjects: names(i.durable_objects.bindings),
      serviceBindings: services(i.services), bindings: { ...i.vars, ...(closed ? { MAPI_HYDRA_CANDIDATE_ENABLED: '0', MAPI_HYDRA_NEW_ISOLATED_NAMESPACE: '0' } : {}),
        HYDRA_SYSTEM_SECRET: 'fixture-system-secret-0123456789abcdef', HYDRA_COOKIE_SECRET: 'fixture-cookie-secret-0123456789abcdef' } },
  ] });
  async function start(persist, closed) { mf = new Miniflare(options(persist, closed)); await mf.getWorker(a.name); await mf.getWorker(i.name); }
  async function stop() { if (mf) { const current = mf; mf = undefined; await current.dispose(); } }
  async function ids() { return mf.listDurableObjectIds('ISSUER', i.name); }
  async function barrier(issuerURL) {
    const storage = await mf.unsafeGetDurableObjectStorage(i.name, 'Issuer', { name: issuerURL });
    return (await storage.exec('SELECT state FROM mapi_mint_settlement_barrier WHERE id = 1'))[0]?.state;
  }

  // No caller binds the closed issuer; its default fetch is private and inert.
  const good = resolve(dir, 'fresh-state'); await start(good, true);
  assert.deepEqual(await ids(), []);
  assert.equal((await (await mf.getWorker(i.name)).fetch('https://issuer-a.example/')).status, 404);
  assert.notEqual((await mf.dispatchFetch(`${origin}/oauth/example/jwks`)).status, 200);
  assert.deepEqual(await ids(), [], 'closed bootstrap instantiated issuer state');
  await stop(); await start(good, false);
  assert.deepEqual(await ids(), [], 'issuer state appeared across bootstrap restart');
  const init = await mf.dispatchFetch(`${origin}/_mapi/admin/init`, { method: 'POST', headers: { authorization: `Bearer ${operator}`, 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Synthetic bootstrap' }) });
  assert.equal(init.status, 200); const projectId = (await init.json()).projectId; assert.ok(projectId);
  const issuerURL = `${origin}/oauth/${projectId}`;
  assert.equal((await mf.dispatchFetch(`${issuerURL}/jwks`)).status, 200);
  assert.equal((await ids()).length, 1); assert.equal(await barrier(issuerURL), 'ready');
  await stop();

  // A private caller reaching discovery during the closed stage is a negative
  // control: it creates a pending barrier that later flags cannot reopen.
  const bad = resolve(dir, 'premature-state'); await start(bad, true);
  const prematureIssuer = `${origin}/oauth/premature`, ns = await mf.getDurableObjectNamespace('ISSUER', i.name);
  const result = await ns.getByName(prematureIssuer).discovery(prematureIssuer, '/.well-known/jwks.json');
  assert.equal(result.status, 200); assert.equal(await barrier(prematureIssuer), 'pending');
  await stop(); await start(bad, false);
  assert.equal(await barrier(prematureIssuer), 'pending', 'later attestation incorrectly reopened pending state');
  await stop();
  await loaded.checkFinal(); assert.equal(digest(await readFile('scripts/test-hydra-closed-bootstrap.mjs')), scriptHash);
  console.log(JSON.stringify({ result: 'passed', candidateManifestSha256: loaded.manifestHash, testSha256: scriptHash,
    closedBootstrapIssuerObjects: 0, finalBarrier: 'ready', prematurePrivateDiscoveryBarrier: 'pending',
    scope: 'local workerd only; no provider namespace, first-deployment, or old-event provenance established' }));
} finally { if (mf) await mf.dispose(); await rm(dir, { recursive: true, force: true }); }

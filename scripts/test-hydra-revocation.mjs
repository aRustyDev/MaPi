import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, randomBytes, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { constants } from 'node:fs';
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, isAbsolute, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { build } from 'esbuild';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { assertMatchingCandidate, treeDigest } from '../src/workers/hydra-issuer/candidate-manifest.mjs';
import { nextgenTestInputs } from './hydra-test-inputs.mjs';

// A supplied directory is an optional already-built fixture. Otherwise build
// everything in a disposable directory, never replacing ignored user inputs.
const prebuilt = process.env.MAPI_HYDRA_PREBUILT_PAIR;
if (prebuilt && (!isAbsolute(prebuilt) || !isAbsolute(process.env.MAPI_HYDRA_CANDIDATE_MANIFEST ?? '') || process.env.MAPI_HYDRA_REVOKE_BARRIER === '1')) throw Error('prebuilt mode requires an absolute pair and manifest and cannot use the barrier subclass');
const predecessor = process.env.MAPI_HYDRA_PREDECESSOR_PAIR;
const predecessorManifestPath = process.env.MAPI_HYDRA_PREDECESSOR_MANIFEST;
if ((predecessor || predecessorManifestPath) && (!prebuilt || !isAbsolute(predecessor ?? '') || !isAbsolute(predecessorManifestPath ?? '') || process.env.MAPI_HYDRA_RESTART_TEST !== '1')) throw Error('predecessor requires absolute pair and manifest, prebuilt mode, and restart mode');
const emulatedSchema = process.env.MAPI_HYDRA_EMULATE_SCHEMA;
if (emulatedSchema && (!['1', '2'].includes(emulatedSchema) || !prebuilt || predecessor || process.env.MAPI_HYDRA_RESTART_TEST !== '1')) throw Error('schema emulation requires version 1 or 2, prebuilt restart mode, and no predecessor');
const migrationFault = process.env.MAPI_HYDRA_MIGRATION_FAULT === '1';
if (migrationFault && !emulatedSchema) throw Error('migration fault requires schema emulation');
const futureSchema = process.env.MAPI_HYDRA_FUTURE_SCHEMA === '1';
if (futureSchema && (!prebuilt || predecessor || emulatedSchema || process.env.MAPI_HYDRA_RESTART_TEST !== '1')) throw Error('future schema test requires prebuilt restart mode without schema emulation or predecessor');
const realGateOutage = process.env.MAPI_HYDRA_REAL_GATE_OUTAGE === '1';
if (realGateOutage && (!prebuilt || predecessor || emulatedSchema || futureSchema || process.env.MAPI_HYDRA_RESTART_TEST === '1' || process.env.MAPI_HYDRA_POSTCOMMIT_PROXY === '1' || process.env.MAPI_HYDRA_REVOKE_BARRIER === '1')) throw Error('real gate outage requires prebuilt mode without other test modes');
const authorityProxy = process.env.MAPI_HYDRA_POSTCOMMIT_PROXY === '1';
if (authorityProxy && (!prebuilt || process.env.MAPI_HYDRA_REVOKE_BARRIER === '1' || process.env.MAPI_HYDRA_RESTART_TEST === '1')) throw Error('authority proxy requires prebuilt mode without other test modes');
const logoutProxyOnly = process.env.MAPI_HYDRA_LOGOUT_PROXY_ONLY === '1';
if (logoutProxyOnly && !authorityProxy) throw Error('logout-only mode requires the authority proxy');
const selectedLogoutCase = process.env.MAPI_HYDRA_PROXY_LOGOUT_CASE;
if (selectedLogoutCase && (!logoutProxyOnly || !/^(code|refresh):(form|sdk)$/.test(selectedLogoutCase))) throw Error('selected logout case requires logout-only mode and a valid case');
const supplied = prebuilt ?? process.env.MAPI_HYDRA_TEST_INPUT_DIR;
const dir = await mkdtemp(resolve(tmpdir(), 'mapi-hydra-revocation-'));
const inputs = supplied ? resolve(supplied) : dir;
let mf;
const deadline = Date.now() + 1800000;
async function bounded(promise, label, timeout = 60000, useDeadline = true) {
  if (useDeadline) timeout = Math.min(timeout, deadline - Date.now());
  if (timeout <= 0) throw new Error('fixture exceeded its 1800000ms overall deadline');
  let timer;
  try { return await Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(new Error(`${label} timed out after ${timeout}ms`)), timeout); })]); }
  finally { clearTimeout(timer); }
}
try {
  if (!supplied) {
    const result = spawnSync('bash', ['scripts/build-nextgen-hydra-test.sh', inputs], { stdio: 'inherit', env: process.env, timeout: 180000 });
    if (result.status !== 0) throw Error(`Nextgen fixture build failed: ${result.status}`);
  }
  const wasm = resolve(inputs, 'worker/generated/nextgen.wasm');
  const baseline = resolve(inputs, 'worker/generated/baseline.json');
  const issuerWasm = resolve(prebuilt ? resolve(prebuilt, '.mapi/hydra-issuer/issuer.wasm') : process.env.MAPI_HYDRA_ISSUER_WASM ?? '.mapi/hydra-issuer/issuer.wasm');
  const digest = bytes => createHash('sha256').update(bytes).digest('hex');
  const sourceFingerprint = async () => ({
    issuerTree: await treeDigest(process.cwd(), ['src/workers/hydra-issuer', 'src/experiments/hydra-sqlite-do']),
    appTree: await treeDigest(process.cwd(), ['worker']),
    test: digest(await readFile('scripts/test-hydra-revocation.mjs')),
    barrier: digest(await readFile('scripts/hydra-revocation-test-issuer.mjs')),
    authorityProxy: digest(await readFile('scripts/hydra-authority-proxy-fixture.mjs')),
    gateProbe: digest(await readFile('scripts/hydra-local-gate-probe.mjs')),
    fixtureInputs: digest(await readFile('scripts/hydra-test-inputs.mjs')),
  });
  const sources = await sourceFingerprint();
  console.log(`Source SHA-256: issuer tree ${sources.issuerTree}, app tree ${sources.appTree}, test ${sources.test}, fixture inputs ${sources.fixtureInputs}`);
  const [nextgenHash, baselineHash, issuerHash] = await Promise.all([wasm, baseline, issuerWasm].map(async path => digest(await readFile(path))));
  console.log(`Test inputs SHA-256: Nextgen Wasm ${nextgenHash}, baseline ${baselineHash}, issuer Wasm ${issuerHash}`);
  let nextgenScript, issuerScript, prebuiltManifest, prebuiltManifestHash, predecessorManifest, predecessorManifestHash;
  const predecessorDir = resolve(dir, 'predecessor');
  if (prebuilt) {
    const manifestBytes = await readFile(process.env.MAPI_HYDRA_CANDIDATE_MANIFEST);
    prebuiltManifest = JSON.parse(manifestBytes); assertMatchingCandidate(prebuiltManifest, prebuiltManifest);
    prebuiltManifestHash = digest(manifestBytes);
    assert.equal(sources.issuerTree, prebuiltManifest.inputs.issuerTreeSha256, 'issuer source mismatch');
    assert.equal(sources.appTree, prebuiltManifest.inputs.ingressTreeSha256, 'app source mismatch');
    assert.equal(nextgenHash, prebuiltManifest.artifacts['Nextgen Wasm']);
    assert.equal(baselineHash, prebuiltManifest.artifacts['Nextgen baseline']);
    assert.equal(issuerHash, prebuiltManifest.artifacts['Issuer Wasm']);
    assert.ok(prebuiltManifest.inputs.qualificationPreparationSha256, 'gated qualification candidate required');
    assert.equal(digest(await readFile('scripts/prepare-hydra-qualification.mjs')), prebuiltManifest.inputs.qualificationPreparationSha256);
    for (const [label, entry] of [['app', 'app.js'], ['issuer', 'worker.js']]) {
      const bundle = resolve(prebuilt, `bundle-${label}`), expected = prebuiltManifest.packages[label].modules;
      const names = (await readdir(bundle, { withFileTypes: true })).filter(x => x.isFile() && x.name !== 'README.md' && !x.name.endsWith('.map')).map(x => x.name).sort();
      assert.deepEqual(names, Object.keys(expected).sort(), `${label} module set mismatch`);
      assert.equal(names.filter(name => name.endsWith('.js')).join(','), entry, `${label} entrypoint mismatch`);
      for (const name of names) {
        assert.match(name, /^[a-zA-Z0-9_.-]+$/); assert.ok(name === entry || name.endsWith('.wasm'));
        assert.equal(digest(await readFile(resolve(bundle, name))), expected[name], `${label} module mismatch`);
        await copyFile(resolve(bundle, name), resolve(dir, name), constants.COPYFILE_EXCL);
        assert.equal(digest(await readFile(resolve(dir, name))), expected[name], `${label} copied module mismatch`);
      }
    }
    nextgenScript = resolve(dir, 'app.js'); issuerScript = resolve(dir, 'worker.js');
    console.log(`Prebuilt qualification manifest SHA-256: ${prebuiltManifestHash}; exact app and issuer modules copied and verified.`);
    if (predecessor) {
      const bytes = await readFile(predecessorManifestPath);
      predecessorManifest = JSON.parse(bytes); assertMatchingCandidate(predecessorManifest, predecessorManifest);
      predecessorManifestHash = digest(bytes);
      assert.notEqual(predecessorManifestHash, prebuiltManifestHash, 'predecessor and replacement manifests must differ');
      assert.notEqual(predecessorManifest.packages.issuer.modules['worker.js'], prebuiltManifest.packages.issuer.modules['worker.js'], 'issuer modules must differ');
      assert.equal(predecessorManifest.inputs.qualificationOrigin, prebuiltManifest.inputs.qualificationOrigin, 'qualification origins differ');
      assert.equal(predecessorManifest.toolchain.compatibilityDate, prebuiltManifest.toolchain.compatibilityDate, 'compatibility dates differ');
      for (const [path, label] of [['src/workers/hydra-issuer/wrangler.app-isolated.jsonc', 'App config'], ['src/workers/hydra-issuer/wrangler.jsonc', 'Issuer config']]) {
        assert.equal(digest(await readFile(resolve(predecessor, path))), predecessorManifest.artifacts[label], `predecessor ${label} mismatch`);
        assert.equal(predecessorManifest.artifacts[label], prebuiltManifest.artifacts[label], `replacement ${label} changed`);
      }
      await mkdir(predecessorDir);
      for (const [label, entry] of [['app', 'app.js'], ['issuer', 'worker.js']]) {
        const bundle = resolve(predecessor, `bundle-${label}`), expected = predecessorManifest.packages[label].modules;
        const names = (await readdir(bundle, { withFileTypes: true })).filter(x => x.isFile() && x.name !== 'README.md' && !x.name.endsWith('.map')).map(x => x.name).sort();
        assert.deepEqual(names, Object.keys(expected).sort(), `predecessor ${label} module set mismatch`);
        assert.equal(names.filter(name => name.endsWith('.js')).join(','), entry);
        for (const name of names) {
          assert.match(name, /^[a-zA-Z0-9_.-]+$/); assert.ok(name === entry || name.endsWith('.wasm'));
          assert.equal(digest(await readFile(resolve(bundle, name))), expected[name], `predecessor ${label} module mismatch`);
          await copyFile(resolve(bundle, name), resolve(predecessorDir, name), constants.COPYFILE_EXCL);
          assert.equal(digest(await readFile(resolve(predecessorDir, name))), expected[name], `predecessor ${label} copy mismatch`);
        }
      }
      console.log(`Predecessor qualification manifest SHA-256: ${predecessorManifestHash}; exact modules copied and verified.`);
    }
  } else {
    const nextgenRedirect = nextgenTestInputs({ wasm, baseline });
    const issuerRedirect = { name: 'issuer-test-input', setup(build) {
      build.onResolve({ filter: /\.mapi\/hydra-issuer\/issuer\.wasm$/ }, () => ({ path: issuerWasm }));
    } };
    const common = { bundle: true, format: 'esm', target: 'es2022', platform: 'neutral', external: ['cloudflare:*'], loader: { '.wasm': 'copy' }, logLevel: 'silent' };
    nextgenScript = resolve(dir, 'nextgen.js'); issuerScript = resolve(dir, 'issuer.js');
    await Promise.all([
      build({ ...common, entryPoints: ['worker/app.js'], outfile: nextgenScript, plugins: [nextgenRedirect] }),
      build({ ...common, entryPoints: [process.env.MAPI_HYDRA_REVOKE_BARRIER === '1' ? 'scripts/hydra-revocation-test-issuer.mjs' : 'src/workers/hydra-issuer/worker.js'], outfile: issuerScript, plugins: [issuerRedirect] }),
    ]);
    const [nextgenBundle, issuerBundle] = await Promise.all([readFile(nextgenScript), readFile(issuerScript)]);
    console.log(`Worker bundle SHA-256: Nextgen ${digest(nextgenBundle)}, issuer ${digest(issuerBundle)}`);
    const repeatDir = resolve(dir, 'repeat'); await mkdir(repeatDir);
    const repeatScript = resolve(repeatDir, 'nextgen.js');
    await build({ ...common, entryPoints: ['worker/app.js'], outfile: repeatScript, plugins: [nextgenRedirect] });
    assert.equal(digest(await readFile(repeatScript)), digest(nextgenBundle), 'identical app inputs must produce identical test bundles');
    console.log(`Repeated Nextgen bundle SHA-256: ${digest(nextgenBundle)}`);
  }
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 4096, privateKeyEncoding: { type: 'pkcs1', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
  const operator = randomUUID();
  const proxyScript = resolve(dir, 'authority-proxy.mjs');
  const gateProbeScript = resolve(dir, 'gate-probe.mjs');
  if (authorityProxy) {
    await copyFile('scripts/hydra-authority-proxy-fixture.mjs', proxyScript, constants.COPYFILE_EXCL);
    assert.equal(digest(await readFile(proxyScript)), sources.authorityProxy);
  }
  if (realGateOutage) {
    await copyFile('scripts/hydra-local-gate-probe.mjs', gateProbeScript, constants.COPYFILE_EXCL);
    assert.equal(digest(await readFile(gateProbeScript)), sources.gateProbe);
  }
  const wasmModules = (await readdir(dir)).filter(name => name.endsWith('.wasm')).map(name => ({ type: 'CompiledWasm', path: resolve(dir, name) }));
  const predecessorWasm = predecessor ? (await readdir(predecessorDir)).filter(name => name.endsWith('.wasm')).map(name => ({ type: 'CompiledWasm', path: resolve(predecessorDir, name) })) : [];
  const modules = (scriptPath, label, old = false) => ({ modulesRoot: old ? predecessorDir : dir, modules: [{ type: 'ESModule', path: scriptPath }, ...(old ? predecessorWasm.filter(item => Object.hasOwn(predecessorManifest.packages[label].modules, basename(item.path))) : prebuilt ? wasmModules.filter(item => Object.hasOwn(prebuiltManifest.packages[label].modules, basename(item.path))) : wasmModules)] });
  let usingPredecessor = !!predecessor;
  const sqlite = className => ({ className, useSQLite: true });
  const named = (name, entrypoint) => ({ name, entrypoint });
  const date = '2026-11-18';
  const configMode = true;
  let appName = 'nextgen', issuerName = 'issuer';
  let appDO = { NEXTGEN_APPLICATION: sqlite('NextgenApplication'), PROJECT_REGISTRY: sqlite('ProjectRegistry') };
  let issuerDO = { ISSUER: sqlite('Issuer') };
  let appService = { HYDRA_ISSUER_WORKER: named(issuerName, 'HydraIssuer') };
  let issuerService = { HYDRA_SESSION_AUTHORITY: named(appName, 'HydraSessionAuthority') };
  let appVars = {}, issuerVars = {};
  if (configMode) {
    const appConfigPath = prebuilt ? resolve(prebuilt, 'src/workers/hydra-issuer/wrangler.app-isolated.jsonc') : 'src/workers/hydra-issuer/wrangler.app-isolated.jsonc';
    const issuerConfigPath = prebuilt ? resolve(prebuilt, 'src/workers/hydra-issuer/wrangler.jsonc') : 'src/workers/hydra-issuer/wrangler.jsonc';
    const appConfigBytes = await readFile(appConfigPath), issuerConfigBytes = await readFile(issuerConfigPath);
    if (prebuilt) {
      assert.equal(digest(appConfigBytes), prebuiltManifest.artifacts['App config']);
      assert.equal(digest(issuerConfigBytes), prebuiltManifest.artifacts['Issuer config']);
    }
    const appConfig = JSON.parse(appConfigBytes), issuerConfig = JSON.parse(issuerConfigBytes);
    const app = appConfig.env.staging, engine = issuerConfig.env.staging;
    assert.equal(app.vars.MAPI_HYDRA_ENABLED, prebuilt ? '1' : '0', 'unexpected app gate');
    assert.equal(engine.vars.MAPI_HYDRA_CANDIDATE_ENABLED, prebuilt ? '1' : '0', 'unexpected issuer gate');
    if (prebuilt) assert.equal(app.vars.MAPI_APP_ORIGIN, prebuiltManifest.inputs.qualificationOrigin);
    assert.equal(engine.vars.MAPI_HYDRA_NEW_ISOLATED_NAMESPACE, '1', 'isolated namespace attestation missing');
    assert.equal(appConfig.compatibility_date, date); assert.equal(issuerConfig.compatibility_date, date);
    appName = app.name; issuerName = engine.name;
    assert.deepEqual(app.services, [{ binding: 'HYDRA_ISSUER_WORKER', service: issuerName, entrypoint: 'HydraIssuer' }]);
    assert.deepEqual(engine.services, [{ binding: 'HYDRA_SESSION_AUTHORITY', service: appName, entrypoint: 'HydraSessionAuthority' }]);
    assert.deepEqual(app.migrations, [{ tag: 'v1', new_sqlite_classes: ['NextgenApplication'] }, { tag: 'v2', new_sqlite_classes: ['ProjectRegistry'] }]);
    assert.deepEqual(engine.migrations, [{ tag: 'v1', new_sqlite_classes: ['Issuer'] }]);
    const bindings = (items) => Object.fromEntries(items.map(({ name, class_name }) => [name, sqlite(class_name)]));
    const services = (items) => Object.fromEntries(items.map(({ binding, service, entrypoint }) => [binding, named(service, entrypoint)]));
    appDO = bindings(app.durable_objects.bindings); issuerDO = bindings(engine.durable_objects.bindings);
    appService = services(app.services); issuerService = services(engine.services);
    appVars = app.vars; issuerVars = engine.vars;
    console.log(`Using config-derived staging Workers: ${appName}, ${issuerName}`);
  }
  const proxyName = 'hydra-test-authority-proxy';
  const gateProbeName = 'hydra-test-gate-probe';
  let appHydraEnabled = '1';
  if (authorityProxy) issuerService = { HYDRA_SESSION_AUTHORITY: named(proxyName, 'AuthorityProxy') };
  const workerOptions = () => convertV4MiniflareOptions({ unsafeInspectDurableObjects: true, resourcePersistencePath: resolve(dir, 'persistent-state'), workers: [
    { name: appName, compatibilityDate: date, ...modules(usingPredecessor ? resolve(predecessorDir, 'app.js') : nextgenScript, 'app', usingPredecessor), durableObjects: appDO, serviceBindings: appService, bindings: { ...appVars, MAPI_APP_ORIGIN: 'https://issuer-a.example', MAPI_HYDRA_ENABLED: appHydraEnabled, MAPI_OFFICIAL_LOGIN: '1', MAPI_LOCAL_TEST: '1', MAPI_OPERATOR_TOKEN: operator, MAPI_MASTER_KEY: Buffer.from(JSON.stringify({ id: 'master-key.pem', pem: privateKey })).toString('base64') } },
    { name: issuerName, compatibilityDate: date, ...modules(usingPredecessor ? resolve(predecessorDir, 'worker.js') : issuerScript, 'issuer', usingPredecessor), durableObjects: issuerDO, serviceBindings: issuerService, bindings: { ...issuerVars, MAPI_HYDRA_CANDIDATE_ENABLED: '1', HYDRA_SYSTEM_SECRET: 'fixture-system-secret-0123456789abcdef', HYDRA_COOKIE_SECRET: 'fixture-cookie-secret-0123456789abcdef' } },
    ...(authorityProxy ? [{ name: proxyName, compatibilityDate: date, modulesRoot: dir, modules: [{ type: 'ESModule', path: proxyScript }], durableObjects: { GATE: sqlite('AuthorityGate') }, serviceBindings: { REAL_AUTHORITY: named(appName, 'HydraSessionAuthority') } }] : []),
    ...(realGateOutage ? [{ name: gateProbeName, compatibilityDate: date, modulesRoot: dir, modules: [{ type: 'ESModule', path: gateProbeScript }], serviceBindings: { ISSUER: named(issuerName, 'HydraIssuer'), AUTHORITY: named(appName, 'HydraSessionAuthority') } }] : []),
  ] });
  mf = new Miniflare(workerOptions());
  await bounded(mf.getWorker(appName), 'Nextgen Worker startup');
  const issuer = await bounded(mf.getWorker(issuerName), 'issuer Worker startup');
  const originA = 'https://issuer-a.example', originB = 'https://issuer-b.example';
  const cookies = new Map();
  function captureCookies(response) {
    const setCookies = typeof response.headers.getSetCookie === 'function'
      ? response.headers.getSetCookie()
      : (response.headers.get('set-cookie') ?? '').split(/,(?=\s*[^;,\s=]+=)/).filter(Boolean);
    for (const header of setCookies) {
      const first = header.split(';', 1)[0]; const separator = first.indexOf('=');
      if (separator < 1) continue;
      const name = first.slice(0, separator).trim(), value = first.slice(separator + 1);
      if (/;\s*max-age=0(?:;|$)/i.test(header) || !value) cookies.delete(name);
      else cookies.set(name, value);
    }
  }
  async function app(path, { method = 'GET', body, rawBody, form = false, auth = false, basic, csrf, origin = originA } = {}) {
    const headers = {};
    if (auth) headers.authorization = `Bearer ${auth === true ? operator : auth}`;
    if (basic) headers.authorization = `Basic ${Buffer.from(`${encodeURIComponent(basic[0])}:${encodeURIComponent(basic[1])}`).toString('base64')}`;
    if (cookies.size) headers.cookie = [...cookies].map(([name, value]) => `${name}=${value}`).join('; ');
    if (body || rawBody !== undefined) headers['content-type'] = form ? 'application/x-www-form-urlencoded' : 'application/json';
    if (form || csrf !== undefined) headers.origin = origin;
    if (csrf !== undefined) headers['x-zitadel-csrf'] = csrf;
    const payload = rawBody !== undefined ? rawBody : body && (form ? new URLSearchParams(body) : JSON.stringify(body));
    // Dispatch through the first configured Worker. getWorker().fetch applies
    // its own Origin check before invoking the Worker; dispatchFetch preserves
    // the browser's synthetic HTTPS Origin without a test-only app wrapper.
    const response = await bounded(mf.dispatchFetch(`${origin}${path}`, {
      method, headers, redirect: 'manual', body: payload,
    }), `public ${method} ${path.split('?')[0]}`, 240000);
    captureCookies(response); return response;
  }
  function location(response) {
    const value = response.headers.get('location'); assert.ok(value, `missing redirect, status ${response.status}`);
    const url = new URL(value, originA);
    if (url.origin === originA) return url.pathname + url.search;
    assert.equal(url.origin, 'https://relying-party.example');
    return url;
  }
  async function publicForm(response) {
    assert.equal(response.status, 200, `form returned ${response.status}`);
    const html = await response.text();
    const action = html.match(/<form method="post" action="([^"]+)">/)?.[1];
    const challenge = html.match(/name="challenge" value="([^"]+)"/)?.[1];
    const csrf = html.match(/name="csrf" value="([A-Za-z0-9_-]+)"/)?.[1];
    assert.ok(action && challenge && csrf, 'challenge form is incomplete');
    return { action, challenge, csrf };
  }
  console.log('Provisioning Nextgen project and synthetic client.');
  let response = await app('/_mapi/admin/init', { method: 'POST', auth: true, body: { name: 'Public E2E' } });
  assert.equal(response.status, 200); const projectId = (await response.json()).projectId;
  const issuerURL = `${originA}/oauth/${projectId}`, prefix = `/oauth/${projectId}`;
  const cookiePrefix = `ory_hydra_${createHash('sha256').update('mapi-hydra-cookie-v1\0').update(issuerURL).digest('hex')}`;
  const email = `public-e2e-${randomUUID()}@example.com`, password = `A-${randomUUID()}!`;
  response = await app('/_mapi/admin/users', { method: 'POST', auth: true, body: { email, password } });
  assert.equal(response.status, 200);
  // The deployable application and issuer entrypoints provision their own
  // confidential clients. Nothing writes directly to either DO's storage.
  const endpoint = '/_mapi/admin/hydra/clients';
  const clientId = `local-${randomUUID()}`;
  const redirect = 'https://relying-party.example/callback';
  const document = { clientId, clientName: 'Local relying party', redirectUris: [redirect] };
  response = await app(endpoint, { method: 'POST', body: document });
  assert.equal(response.status, 404, 'unauthenticated provisioning must be hidden');
  response = await app(endpoint, { method: 'POST', auth: 'wrong-operator-token', body: document });
  assert.equal(response.status, 404, 'wrong operator token accepted');
  response = await app(endpoint, { auth: true });
  assert.equal(response.status, 404, 'wrong provisioning method must be hidden');
  response = await app(endpoint, { method: 'POST', auth: true, origin: 'https://unregistered.example', body: document });
  assert.equal(response.status, 404, 'unregistered origin accepted');
  for (const invalid of [
    { ...document, redirectUris: ['http://relying-party.example/callback'] },
    { ...document, redirectUris: ['https://relying-party.example/callback#fragment'] },
    { ...document, clientSecret: 'client-supplied-secret' },
    { ...document, grantTypes: ['client_credentials'] },
    { ...document, projectId: 'foreign-project' },
    { ...document, clientId: '' },
    { ...document, redirectUris: [] },
  ]) {
    response = await app(endpoint, { method: 'POST', auth: true, body: invalid });
    assert.equal(response.status, 400, 'invalid client registration was accepted');
  }
  response = await app(endpoint, { method: 'POST', auth: true, rawBody: '{' });
  assert.equal(response.status, 400, 'malformed JSON was accepted');
  response = await app(endpoint, { method: 'POST', auth: true, rawBody: JSON.stringify({ ...document, padding: 'x'.repeat(70000) }) });
  assert.ok([400, 413].includes(response.status), 'oversized registration was accepted');
  response = await app(endpoint, { method: 'POST', auth: true, body: document });
  assert.equal(response.status, 201, `client registration returned ${response.status}`);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const created = await response.json();
  assert.equal(created.clientId, clientId); assert.ok(typeof created.clientSecret === 'string' && created.clientSecret.length >= 24);
  assert.deepEqual(Object.keys(created).sort(), ['clientId', 'clientSecret']);
  // Keep the initial response only as a test oracle, then simulate its loss:
  // an exact retry must neither redeliver that secret nor replace the client.
  // The later successful exchange checks that the first secret still works.
  const clientSecret = created.clientSecret;
  response = await app(endpoint, { method: 'POST', auth: true, body: document });
  assert.ok(response.status >= 400, 'duplicate client registration was accepted');
  assert.ok(!(await response.text()).includes(clientSecret), 'duplicate response disclosed client secret');
  response = await app('/_mapi/admin/projects', { method: 'POST', auth: true, body: { name: 'Second project', origin: originB } });
  assert.equal(response.status, 200, `second project registration returned ${response.status}`);
  const projectB = (await response.json()).projectId; assert.notEqual(projectB, projectId);
  response = await app(endpoint, { method: 'POST', auth: true, origin: originB, body: { ...document, redirectUris: ['https://other-relying-party.example/callback'] } });
  assert.equal(response.status, 201, `second-project client registration returned ${response.status}`);
  const foreign = await response.json(); assert.equal(foreign.clientId, clientId);
  assert.ok(typeof foreign.clientSecret === 'string' && foreign.clientSecret !== clientSecret, 'project secrets must differ');
  response = await bounded(issuer.fetch('https://issuer-a.example/admin/clients', { method: 'POST' }), 'public issuer admin');
  assert.equal(response.status, 404, 'issuer exposed public Admin route');
  const verifier = randomBytes(32).toString('base64url');
  const challenge = createHash('sha256').update(verifier).digest('base64url');
  const query = new URLSearchParams({ response_type: 'code', client_id: clientId, redirect_uri: redirect, scope: 'openid offline_access', state: 'fixture-state-123', nonce: 'fixture-nonce-123', code_challenge: challenge, code_challenge_method: 'S256' });
  const invalidRedirect = new URLSearchParams(query); invalidRedirect.set('redirect_uri', 'https://attacker.example/callback');
  response = await app(`${prefix}/authorize?${invalidRedirect}`);
  // The current authorization orchestrator maps Hydra error responses to 503;
  // the public error-profile gap is tracked separately. No redirect is safe.
  assert.ok(response.status >= 400, 'unregistered redirect was accepted');
  assert.equal(response.headers.has('location'), false, 'unregistered redirect was used');
  assert.doesNotMatch(await response.text(), /(?:access_token|refresh_token|id_token)/i, 'unregistered redirect response contained tokens');
  response = await app(`/oauth/${projectB}/authorize?${query}`, { origin: originB });
  assert.ok(response.status >= 400, 'foreign project accepted the first project redirect');
  assert.equal(response.headers.has('location'), false, 'foreign project redirected to first project callback');
  assert.doesNotMatch(await response.text(), /(?:access_token|refresh_token|id_token)/i, 'foreign response contained tokens');
  async function issueCode() {
  response = await app(`${prefix}/authorize?${query}`);
  assert.ok([302, 303].includes(response.status), `authorize returned ${response.status}`);
  let path = location(response); assert.equal(typeof path, 'string');
  let loginURL = new URL(path, originA);
  assert.equal(loginURL.pathname, `${prefix}/phase0/login`);
  const loginChallenge = loginURL.searchParams.get('login_challenge'); assert.ok(loginChallenge);
  const loginCookiePattern = new RegExp(`^${cookiePrefix}_login_csrf_[0-9]+$`);
  assert.ok([...cookies.keys()].some(name => loginCookiePattern.test(name)), 'issuer-scoped login CSRF cookie missing');
  response = await app(path); assert.equal(response.status, 200);
  assert.ok((await response.text()).includes(`post-sign-in-url="${prefix}/phase0/continue?challenge=${loginChallenge}"`), 'login page has wrong continuation');
  // The fixture uses the real Nextgen password form; it does not run the SDK UI.
  if (!cookies.has('__Host-zitadel_session')) {
    response = await app('/login', { method: 'POST', form: true, body: { email, password } });
    assert.equal(response.status, 303);
    assert.ok(cookies.has('__Host-zitadel_session'), 'Nextgen session cookie missing');
  }
  response = await app(`${prefix}/phase0/continue?challenge=${encodeURIComponent(loginChallenge)}`);
  const loginForm = await publicForm(response);
  assert.equal(loginForm.action, `${prefix}/phase0/accept`);
  response = await app(loginForm.action, { method: 'POST', form: true, body: { challenge: loginForm.challenge, csrf: 'incorrect' } });
  assert.equal(response.status, 403, 'incorrect login CSRF accepted');
  response = await app(loginForm.action, { method: 'POST', form: true, body: { challenge: loginForm.challenge, csrf: loginForm.csrf } });
  assert.equal(response.status, 303); path = location(response); assert.equal(typeof path, 'string');
  response = await app(path);
  assert.ok([302, 303].includes(response.status), `login continuation returned ${response.status}`);
  path = location(response); assert.equal(typeof path, 'string');
  let consentURL = new URL(path, originA);
  assert.equal(consentURL.pathname, `${prefix}/phase0/consent`);
  const consentCookiePattern = new RegExp(`^${cookiePrefix}_consent_csrf_[0-9]+$`);
  assert.ok([...cookies.keys()].some(name => consentCookiePattern.test(name)), 'issuer-scoped consent CSRF cookie missing');
  response = await app(path); const consentForm = await publicForm(response);
  assert.equal(consentForm.action, `${prefix}/phase0/consent`);
  response = await app(consentForm.action, { method: 'POST', form: true, body: { challenge: consentForm.challenge, csrf: 'incorrect' } });
  assert.equal(response.status, 403, 'incorrect consent CSRF accepted');
  response = await app(consentForm.action, { method: 'POST', form: true, body: { challenge: consentForm.challenge, csrf: consentForm.csrf } });
  assert.equal(response.status, 303); path = location(response); assert.equal(typeof path, 'string');
  response = await app(path);
  assert.ok([302, 303].includes(response.status), `consent continuation returned ${response.status}`);
  const callback = location(response); assert.ok(callback instanceof URL);
  assert.equal(callback.origin + callback.pathname, redirect);
  assert.equal(callback.searchParams.get('state'), 'fixture-state-123');
  const code = callback.searchParams.get('code'); assert.ok(code, 'missing authorization code');
  return code;
  }
  let db = await mf.unsafeGetDurableObjectStorage(issuerName, 'Issuer', { name: issuerURL });
  const basic = [clientId, clientSecret];
  // Hydra persists refresh signatures directly; access signatures use SHA-384.
  const refreshSignature = token => token.split('.').at(-1);
  async function binding(token) {
    const [row] = await db.exec('SELECT request_id FROM hydra_oauth2_refresh WHERE signature = ?', refreshSignature(token));
    assert.ok(row?.request_id, 'refresh credential has no stored grant');
    const [grant] = await db.exec('SELECT grant_id, session_id, closed FROM mapi_grant_binding WHERE grant_id = ?', row.request_id);
    assert.ok(grant, 'refresh credential has no grant binding');
    return grant;
  }
  async function closed(grant) {
    const [row] = await db.exec('SELECT closed FROM mapi_grant_binding WHERE grant_id = ?', grant.grant_id);
    return row?.closed;
  }
  async function stateDigest() {
    const rows = await Promise.all([
      db.exec('SELECT signature, active FROM hydra_oauth2_refresh ORDER BY signature'),
      db.exec('SELECT signature, active FROM hydra_oauth2_access ORDER BY signature'),
      db.exec('SELECT grant_id, epoch, closed FROM mapi_grant_binding ORDER BY grant_id'),
      db.exec('SELECT attempt_id, grant_id, epoch, state FROM mapi_mint_attempt ORDER BY attempt_id'),
    ]);
    return digest(Buffer.from(JSON.stringify(rows)));
  }
  async function mint() {
    const code = await issueCode();
    const result = await app(`${prefix}/token`, { method: 'POST', form: true, basic, body: { grant_type: 'authorization_code', code, redirect_uri: redirect, code_verifier: verifier } });
    assert.equal(result.status, 200, `code exchange returned ${result.status}`);
    const token = await result.json(); assert.ok(token.access_token && token.refresh_token);
    return token;
  }
  async function refresh(token) {
    return app(`${prefix}/token`, { method: 'POST', form: true, basic, body: { grant_type: 'refresh_token', refresh_token: token } });
  }
  async function revoke(token, options = {}) {
    return app(options.path ?? `${prefix}/revoke`, { method: 'POST', form: true, basic: options.basic ?? basic,
      origin: options.origin ?? originA, body: { token, ...(options.extra ?? {}) } });
  }
  async function resultIs(result, status, { empty = false, token } = {}) {
    assert.equal(result.status, status, `revocation returned ${result.status}, expected ${status}`);
    assert.match(result.headers.get('cache-control') ?? '', /no-store/i);
    const text = await result.text();
    if (empty) assert.equal(text, '', 'revocation success must be empty');
    if (status === 400 || status === 401) {
      assert.match(result.headers.get('content-type') ?? '', /^application\/json\b/i);
      assert.deepEqual(JSON.parse(text), { error: status === 400 ? 'invalid_request' : 'invalid_client' });
      if (status === 401) assert.match(result.headers.get('www-authenticate') ?? '', /^Basic\b/i);
    }
    if (token) assert.ok(!text.includes(token), 'revocation response exposed a token');
    assert.doesNotMatch(text, /(?:access_token|refresh_token|id_token)"\s*:/i);
  }
  const first = await mint();
  const firstGrant = await binding(first.refresh_token);
  let snapshot = await stateDigest();
  response = await app(`${prefix}/revoke`, { method: 'POST', form: true, body: { token: first.refresh_token } });
  await resultIs(response, 401, { token: first.refresh_token });
  response = await revoke(first.refresh_token, { basic: [clientId, 'incorrect-secret'] });
  await resultIs(response, 401, { token: first.refresh_token });
  response = await revoke(first.refresh_token, { extra: { client_id: clientId, client_secret: clientSecret } });
  await resultIs(response, 400, { token: first.refresh_token });
  response = await app(`${prefix}/revoke`, { method: 'POST', form: true, basic, rawBody: 'token=a&token=b' });
  await resultIs(response, 400);
  response = await app(`${prefix}/revoke`, { method: 'POST', form: true, basic, rawBody: '' });
  await resultIs(response, 400);
  response = await revoke('not-a-token');
  await resultIs(response, 200, { empty: true });
  response = await revoke(first.refresh_token, { path: `/oauth/${projectB}/revoke`, origin: originB, basic: [clientId, foreign.clientSecret] });
  await resultIs(response, 200, { empty: true });
  // Preserve the signature while modifying the payload, so signature lookup
  // alone cannot authorize closing the real token's grant.
  const dot = first.refresh_token.indexOf('.');
  assert.ok(dot > 0, 'unexpected refresh token shape');
  // Mutate a middle payload character rather than trailing base64 padding
  // bits, so the decoded MAC input always changes while the signature remains.
  const changed = Math.floor(dot / 2);
  const forged = `${first.refresh_token.slice(0, changed)}${first.refresh_token[changed] === 'A' ? 'B' : 'A'}${first.refresh_token.slice(changed + 1)}`;
  response = await revoke(forged);
  await resultIs(response, 200, { empty: true });
  assert.equal(await stateDigest(), snapshot, 'rejected or foreign revocation mutated issuer state');
  assert.equal(await closed(firstGrant), 0);
  console.log('Client authentication, malformed forms, unknown, foreign, and forged credentials are isolated.');

  response = await app(endpoint, { method: 'POST', auth: true, body: { ...document, clientId: `other-${randomUUID()}` } });
  assert.equal(response.status, 201); const otherClient = await response.json();
  snapshot = await stateDigest();
  response = await revoke(first.refresh_token, { basic: [otherClient.clientId, otherClient.clientSecret] });
  await resultIs(response, 200, { empty: true });
  assert.equal(await stateDigest(), snapshot, 'wrong-owner revocation mutated issuer state');
  const neighbor = await mint();
  const neighborGrant = await binding(neighbor.refresh_token);
  assert.notEqual(firstGrant.grant_id, neighborGrant.grant_id);
  assert.equal(firstGrant.session_id, neighborGrant.session_id, 'adjacent grants must share the real session');
  response = await revoke(first.access_token, { path: `${prefix}/oauth2/revoke` });
  await resultIs(response, 200, { empty: true });
  assert.equal(await closed(firstGrant), 1);
  assert.equal(await closed(neighborGrant), 0);
  response = await refresh(first.refresh_token); assert.equal(response.status, 400);
  response = await refresh(neighbor.refresh_token); assert.equal(response.status, 200);
  const neighborRotated = await response.json(); assert.ok(neighborRotated.refresh_token);
  response = await revoke(neighborRotated.refresh_token);
  await resultIs(response, 200, { empty: true });
  response = await revoke(neighborRotated.refresh_token);
  await resultIs(response, 200, { empty: true });
  response = await refresh(neighborRotated.refresh_token); assert.equal(response.status, 400);
  console.log('Access and refresh revoke exactly one grant; repeated revocation is uniform.');

  const fault = await mint(); const faultGrant = await binding(fault.refresh_token);
  await db.exec("CREATE TRIGGER test_revoke_failure BEFORE UPDATE OF closed ON mapi_grant_binding WHEN OLD.closed = 0 AND NEW.closed = 1 BEGIN SELECT RAISE(ABORT, 'injected revoke failure'); END");
  try {
    response = await revoke(fault.refresh_token);
    await resultIs(response, 503, { token: fault.refresh_token });
    assert.equal(await closed(faultGrant), 0, 'faulted revocation partially closed grant');
  } finally { await db.exec('DROP TRIGGER test_revoke_failure'); }
  response = await revoke(fault.refresh_token); await resultIs(response, 200, { empty: true });
  assert.equal(await closed(faultGrant), 1);

  const offline = await mint(); const offlineGrant = await binding(offline.refresh_token);
  const originalService = issuerService;
  issuerService = {};
  await bounded(mf.setOptions(workerOptions()), 'disable authority binding', 120000);
  db = await mf.unsafeGetDurableObjectStorage(issuerName, 'Issuer', { name: issuerURL });
  response = await revoke(offline.refresh_token); await resultIs(response, 200, { empty: true });
  assert.equal(await closed(offlineGrant), 1);
  issuerService = originalService;
  await bounded(mf.setOptions(workerOptions()), 'restart issuer with authority', 120000);
  db = await mf.unsafeGetDurableObjectStorage(issuerName, 'Issuer', { name: issuerURL });
  response = await revoke(offline.refresh_token); await resultIs(response, 200, { empty: true });
  assert.equal(await closed(offlineGrant), 1, 'grant fence was not durable across restart');
  response = await refresh(offline.refresh_token); assert.equal(response.status, 400);
  console.log('Transaction faults fail closed; revocation survives authority outage and Worker restart.');

  if (realGateOutage) {
    const code = await issueCode(), refreshToken = await mint(), neighborToken = await mint();
    const grant = await binding(refreshToken.refresh_token);
    const [identityRow] = await db.exec('SELECT issuer, project_id, subject, session_id, route_generation FROM mapi_grant_binding WHERE grant_id = ?', grant.grant_id);
    assert.ok(identityRow);
    const identity = { issuer: identityRow.issuer, projectId: identityRow.project_id, userId: identityRow.subject,
      sessionId: identityRow.session_id, routeGeneration: identityRow.route_generation };
    const probe = async (path, body, form = false) => {
      const headers = { 'x-fixture-issuer': issuerURL, 'content-type': form ? 'application/x-www-form-urlencoded' : 'application/json' };
      if (form) headers.authorization = `Basic ${Buffer.from(`${encodeURIComponent(clientId)}:${encodeURIComponent(clientSecret)}`).toString('base64')}`;
      return bounded((await mf.getWorker(gateProbeName)).fetch(`${originA}/fixture/${path}`, { method: 'POST', headers, body: form ? new URLSearchParams(body) : JSON.stringify(body) }), `local gate ${path}`);
    };
    const authority = async () => (await (await probe('authority', identity)).json()).status;
    const codeBody = { grant_type: 'authorization_code', code, redirect_uri: redirect, code_verifier: verifier };
    const refreshBody = { grant_type: 'refresh_token', refresh_token: refreshToken.refresh_token };
    assert.equal(await authority(), 'active', 'real authority did not start active');
    appHydraEnabled = '0'; await bounded(mf.setOptions(workerOptions()), 'disable real Nextgen Hydra gate', 120000);
    db = await mf.unsafeGetDurableObjectStorage(issuerName, 'Issuer', { name: issuerURL });
    assert.equal(await authority(), 'unavailable', 'real disabled authority did not fail closed');
    const relevantState = async () => digest(JSON.stringify([await stateDigest(),
      await db.exec('SELECT signature, active FROM hydra_oauth2_code ORDER BY signature'),
      await db.exec('SELECT signature, active FROM hydra_oauth2_pkce ORDER BY signature'),
      await db.exec('SELECT digest, attempt_id, grant_id, epoch FROM mapi_access_receipt ORDER BY digest'),
      await db.exec('SELECT issuer, project_id, subject, session_id, epoch, route_generation, closed FROM mapi_session_fence ORDER BY session_id'),
      await db.exec('SELECT grant_id, epoch, done FROM mapi_grant_cleanup ORDER BY grant_id, epoch')]));
    const before = await relevantState();
    for (const body of [codeBody, refreshBody]) {
      const denied = await probe('token', body, true);
      assert.equal(denied.status, 503, 'disabled authority allowed token exchange');
      assert.doesNotMatch(await denied.text(), /"(?:access_token|refresh_token|id_token)"\s*:/, 'disabled authority returned credentials');
    }
    assert.equal(await relevantState(), before, 'authority admission failure changed issuer token or receipt state');
    appHydraEnabled = '1'; await bounded(mf.setOptions(workerOptions()), 'restore real Nextgen Hydra gate', 120000);
    db = await mf.unsafeGetDurableObjectStorage(issuerName, 'Issuer', { name: issuerURL });
    assert.equal(await authority(), 'active', 'real authority did not recover');
    let recovered = await probe('token', codeBody, true); assert.equal(recovered.status, 200, 'code did not survive admission failure');
    assert.ok((await recovered.json()).access_token);
    recovered = await probe('token', refreshBody, true); assert.equal(recovered.status, 200, 'refresh did not survive admission failure');
    assert.ok((await recovered.json()).refresh_token);
    recovered = await probe('token', codeBody, true); assert.equal(recovered.status, 400, 'recovered code replay succeeded');
    assert.equal((await recovered.json()).error, 'invalid_grant');
    recovered = await probe('token', refreshBody, true); assert.equal(recovered.status, 400, 'recovered refresh replay succeeded');
    assert.equal((await recovered.json()).error, 'invalid_grant');
    recovered = await refresh(neighborToken.refresh_token); assert.equal(recovered.status, 200, 'neighboring grant failed after recovery');
    console.log('Real disabled Nextgen authority denied code and refresh without issuer mutation; restored authority accepted both and preserved a neighboring grant.');
  } else if (process.env.MAPI_HYDRA_REVOKE_BARRIER === '1') {
    const raced = await mint(); const raceGrant = await binding(raced.refresh_token);
    const namespace = await mf.getDurableObjectNamespace('ISSUER', issuerName);
    const stub = namespace.getByName(issuerURL);
    await stub.armPostCommitGate();
    const pending = refresh(raced.refresh_token);
    try {
      const end = Date.now() + 30000;
      while (!(await stub.gateArrived())) {
        if (Date.now() > end) throw Error('refresh did not reach post-commit barrier');
        await new Promise(resolve => setTimeout(resolve, 20));
      }
      const [old] = await db.exec('SELECT active FROM hydra_oauth2_refresh WHERE signature = ?', refreshSignature(raced.refresh_token));
      assert.equal(old?.active, 0, 'barrier was not after refresh commit');
      response = await revoke(raced.refresh_token); await resultIs(response, 200, { empty: true });
      assert.equal(await closed(raceGrant), 1);
    } finally { await stub.releasePostCommitGate(); }
    const racedResult = await pending;
    assert.ok([400, 503].includes(racedResult.status), `post-commit revoked refresh returned ${racedResult.status}`);
    const body = await racedResult.text();
    assert.doesNotMatch(body, /(?:access_token|refresh_token|id_token)"\s*:/i);
    console.log('Post-commit revocation of an authenticated inactive refresh prevented release.');

    // Strict reuse detection can close a grant while the winning mutation is
    // still awaiting its final authority check. Force that ordering instead of
    // inferring it from an uncontrolled Promise.all race.
    const reuseRace = await mint(), reuseGrant = await binding(reuseRace.refresh_token);
    const adjacent = await mint(), adjacentGrant = await binding(adjacent.refresh_token);
    await stub.armPostCommitGate();
    const pendingWinner = refresh(reuseRace.refresh_token);
    try {
      const end = Date.now() + 30000;
      while (!(await stub.gateArrived())) {
        if (Date.now() > end) throw Error('refresh did not reach reuse barrier');
        await new Promise(resolve => setTimeout(resolve, 20));
      }
      const [old] = await db.exec('SELECT active FROM hydra_oauth2_refresh WHERE signature = ?', refreshSignature(reuseRace.refresh_token));
      assert.equal(old?.active, 0, 'reuse barrier was not after commit');
      const replay = await refresh(reuseRace.refresh_token);
      assert.equal(replay.status, 400, 'authenticated replay must fail');
      const replayBody = await replay.json();
      assert.equal(replayBody.error, 'invalid_grant');
      assert.equal(replayBody.refresh_token, undefined);
      assert.equal(await closed(reuseGrant), 1, 'replay did not close its grant');
      assert.equal(await closed(adjacentGrant), 0, 'replay closed the adjacent grant');
    } finally { await stub.releasePostCommitGate(); }
    const withheld = await pendingWinner;
    assert.ok([400, 503].includes(withheld.status), `closed grant released a response: ${withheld.status}`);
    assert.doesNotMatch(await withheld.text(), /(?:access_token|refresh_token|id_token)"\s*:/i);
    response = await refresh(adjacent.refresh_token);
    assert.equal(response.status, 200, 'adjacent grant failed after replay quarantine');

    // In the opposite ordering, a completed release may be observed before a
    // later replay closes that grant. It must never release a second response.
    const firstRelease = await mint(), firstGrant = await binding(firstRelease.refresh_token);
    response = await refresh(firstRelease.refresh_token);
    assert.equal(response.status, 200, 'uncontested rotation failed');
    const successor = await response.json(); assert.ok(successor.refresh_token);
    response = await refresh(firstRelease.refresh_token);
    assert.equal(response.status, 400, 'replay after release succeeded');
    assert.equal((await response.json()).error, 'invalid_grant');
    assert.equal(await closed(firstGrant), 1, 'post-release replay did not close its grant');
    response = await refresh(successor.refresh_token);
    assert.equal(response.status, 400, 'successor remained refreshable after replay');
    console.log('Both strict refresh replay orderings passed; only a released winner can precede quarantine.');

    // The real authority is active when the final check is made. The test-only
    // wrapper then simulates its result becoming unavailable or throwing
    // before it reaches the production orchestrator, after Hydra has committed.
    const healthy = await mint(), healthyGrant = await binding(healthy.refresh_token);
    for (const kind of ['code', 'refresh']) {
      for (const failure of ['unavailable', 'throw']) {
        let token, grant, send, retry;
        if (kind === 'refresh') {
          token = await mint(); grant = await binding(token.refresh_token);
          send = () => refresh(token.refresh_token);
          retry = send;
        } else {
          const code = await issueCode();
          const [row] = await db.exec('SELECT request_id FROM hydra_oauth2_code WHERE signature = ?', code.split('.').at(-1));
          assert.ok(row?.request_id, 'code has no stored grant');
          const [identity] = await db.exec('SELECT grant_id, session_id, closed FROM mapi_grant_binding WHERE grant_id = ?', row.request_id);
          assert.ok(identity, 'code grant binding missing'); grant = identity;
          const body = { grant_type: 'authorization_code', code, redirect_uri: redirect, code_verifier: verifier };
          send = () => app(`${prefix}/token`, { method: 'POST', form: true, basic, body });
          retry = send;
        }
        await stub.armPostCommitGate(failure);
        const pendingFault = send();
        let attemptId;
        try {
          const end = Date.now() + 30000;
          while (!(await stub.gateArrived())) {
            if (Date.now() > end) throw Error('mint did not reach authority fault barrier');
            await new Promise(resolve => setTimeout(resolve, 20));
          }
          assert.equal(await stub.gateObserved(), 'active', 'real authority was not active before injection');
          const rows = await db.exec("SELECT a.attempt_id, a.state, COUNT(r.digest) AS links FROM mapi_mint_attempt a LEFT JOIN mapi_access_receipt r ON r.attempt_id = a.attempt_id WHERE a.grant_id = ? AND a.kind = ? AND a.state = 'committed' GROUP BY a.attempt_id, a.state", grant.grant_id, kind);
          assert.equal(rows.length, 1, 'exactly one committed mint must be held');
          assert.equal(rows[0].links, 1, 'committed mint has no credential receipt');
          attemptId = rows[0].attempt_id;
          const [access] = await db.exec('SELECT COUNT(*) AS n FROM mapi_access_receipt r JOIN hydra_oauth2_access h ON h.signature = r.digest AND h.request_id = r.grant_id AND h.active = 1 WHERE r.attempt_id = ? AND r.grant_id = ?', attemptId, grant.grant_id);
          assert.equal(access.n, 1, 'receipt did not identify the committed Hydra access row');
          assert.equal(await closed(grant), 0, 'grant closed before injected fault');
        } finally { await stub.releasePostCommitGate(); }
        const faultResponse = await pendingFault;
        assert.equal(faultResponse.status, 503, `${kind} ${failure} returned ${faultResponse.status}`);
        const faultBody = await faultResponse.json();
        assert.deepEqual(faultBody, { error: 'temporarily_unavailable' });
        const [settled] = await db.exec('SELECT state FROM mapi_mint_attempt WHERE attempt_id = ?', attemptId);
        assert.equal(settled?.state, 'denied', 'faulted committed mint was not denied');
        assert.equal(await closed(grant), 1, 'faulted grant was not closed');
        const cleanupEnd = Date.now() + 30000;
        while (true) {
          const [job] = await db.exec('SELECT done FROM mapi_grant_cleanup WHERE grant_id = ?', grant.grant_id);
          assert.ok(job && [0, 1].includes(job.done), 'faulted grant cleanup was not recorded');
          if (job.done === 1) break;
          if (Date.now() > cleanupEnd) throw Error('faulted grant cleanup did not complete');
          await new Promise(resolve => setTimeout(resolve, 50));
        }
        for (const table of ['hydra_oauth2_access', 'hydra_oauth2_refresh']) {
          const [remaining] = await db.exec(`SELECT COUNT(*) AS n FROM ${table} WHERE request_id = ?`, grant.grant_id);
          assert.equal(remaining.n, 0, `faulted grant retained ${table} rows after cleanup`);
        }
        assert.equal(await closed(healthyGrant), 0, 'authority fault closed an adjacent grant');
        response = await retry();
        assert.equal(response.status, 400, 'faulted credential could be reused');
        const retryBody = await response.json();
        assert.equal(retryBody.error, 'invalid_grant');
        assert.equal(retryBody.access_token, undefined); assert.equal(retryBody.refresh_token, undefined);
      }
    }
    response = await refresh(healthy.refresh_token);
    assert.equal(response.status, 200, 'adjacent grant did not survive post-commit authority failures');
    console.log('Post-commit authority unavailable and exception withheld both code and refresh responses; committed receipts were denied and exact grants closed.');

    // Exercise the actual managed logout path, after the real final Nextgen
    // check has returned active but before its result reaches token release.
    for (const kind of ['code', 'refresh']) for (const logoutMode of ['form', 'sdk']) {
      cookies.clear();
      let grant, send;
      if (kind === 'refresh') {
        const token = await mint(); grant = await binding(token.refresh_token);
        send = () => refresh(token.refresh_token);
      } else {
        const code = await issueCode();
        const [row] = await db.exec('SELECT request_id FROM hydra_oauth2_code WHERE signature = ?', code.split('.').at(-1));
        assert.ok(row?.request_id, 'logout code has no stored grant');
        [grant] = await db.exec('SELECT grant_id, session_id, closed FROM mapi_grant_binding WHERE grant_id = ?', row.request_id);
        assert.ok(grant, 'logout code grant binding missing');
        const body = { grant_type: 'authorization_code', code, redirect_uri: redirect, code_verifier: verifier };
        send = () => app(`${prefix}/token`, { method: 'POST', form: true, basic, body });
      }
      const logoutCookies = new Map(cookies);
      cookies.clear();
      const neighbor = await mint(), neighborGrant = await binding(neighbor.refresh_token);
      assert.notEqual(neighborGrant.session_id, grant.session_id, 'neighbor must have a different real Nextgen session');
      cookies.clear(); for (const [name, value] of logoutCookies) cookies.set(name, value);
      response = await app('/app'); assert.equal(response.status, 200);
      const csrf = (await response.text()).match(/name="csrf" value="([A-Za-z0-9_-]+)"/)?.[1];
      assert.ok(csrf, 'missing Nextgen logout CSRF');
      const logout = value => logoutMode === 'form'
        ? app('/logout', { method: 'POST', form: true, body: { csrf: value } })
        : app(`/__nextgen/api/v1/sessions/me?project_id=${encodeURIComponent(projectId)}`, { method: 'DELETE', csrf: value });
      await stub.armPostCommitGate();
      const pendingLogout = send();
      let attemptId;
      try {
        const end = Date.now() + 30000;
        while (!(await stub.gateArrived())) {
          if (Date.now() > end) throw Error('mint did not reach logout barrier');
          await new Promise(resolve => setTimeout(resolve, 20));
        }
        assert.equal(await stub.gateObserved(), 'active', 'real final authority check was not active');
        const rows = await db.exec("SELECT attempt_id FROM mapi_mint_attempt WHERE grant_id = ? AND kind = ? AND state = 'committed'", grant.grant_id, kind);
        assert.equal(rows.length, 1, 'logout barrier did not hold one committed attempt');
        attemptId = rows[0].attempt_id;
        response = await logout('incorrect');
        assert.equal(response.status, 403, 'bad logout CSRF was accepted');
        assert.equal(await closed(grant), 0, 'bad logout CSRF closed the grant');
        response = await logout(csrf);
        assert.equal(response.status, logoutMode === 'form' ? 303 : 204, `${logoutMode} logout returned ${response.status}`);
        assert.equal(await closed(grant), 1, 'managed logout did not close held grant');
        assert.equal(await closed(neighborGrant), 0, 'managed logout closed a different session');
        cookies.clear(); for (const [name, value] of logoutCookies) cookies.set(name, value);
        response = await app('/app');
        assert.equal(response.status, 303, 'logged-out Nextgen session remained active');
      } finally { await stub.releasePostCommitGate(); }
      const denied = await pendingLogout;
      assert.ok([400, 503].includes(denied.status), `logout released held ${kind} credentials`);
      const deniedBody = await denied.json();
      assert.equal(deniedBody.access_token, undefined); assert.equal(deniedBody.refresh_token, undefined); assert.equal(deniedBody.id_token, undefined);
      const [settled] = await db.exec('SELECT state FROM mapi_mint_attempt WHERE attempt_id = ?', attemptId);
      assert.equal(settled?.state, 'denied', 'logout did not deny the held committed attempt');
      response = await send(); assert.equal(response.status, 400, 'logged-out credential remained usable');
      response = await refresh(neighbor.refresh_token);
      assert.equal(response.status, 200, 'other session did not survive logout');
    }
    console.log('Real form and SDK logout after the active final check withheld code and refresh responses and preserved separate Nextgen sessions.');
  } else if (authorityProxy) {
    const gateNamespace = await mf.getDurableObjectNamespace('GATE', proxyName);
    const gate = gateNamespace.getByName('qualification');
    if (!logoutProxyOnly) {
      const healthy = await mint(), healthyGrant = await binding(healthy.refresh_token);
      for (const kind of ['code', 'refresh']) for (const failure of ['unavailable', 'throw', 'timeout']) {
        let grant, send;
        if (kind === 'refresh') {
          const token = await mint(); grant = await binding(token.refresh_token);
          send = () => refresh(token.refresh_token);
        } else {
          const code = await issueCode();
          const [row] = await db.exec('SELECT request_id FROM hydra_oauth2_code WHERE signature = ?', code.split('.').at(-1));
          assert.ok(row?.request_id, 'code has no stored grant');
          [grant] = await db.exec('SELECT grant_id, session_id, closed FROM mapi_grant_binding WHERE grant_id = ?', row.request_id);
          assert.ok(grant, 'code grant binding missing');
          const body = { grant_type: 'authorization_code', code, redirect_uri: redirect, code_verifier: verifier };
          send = () => app(`${prefix}/token`, { method: 'POST', form: true, basic, body });
        }
        await gate.armPostCommitGate(failure);
        const pending = send();
        let attemptId, faultResponse;
        try {
          const end = Date.now() + 30000;
          while (!(await gate.gateArrived())) {
            if (Date.now() > end) throw Error('mint did not reach authority proxy gate');
            await new Promise(resolve => setTimeout(resolve, 10));
          }
          assert.equal(await gate.gateObserved(), 'active', 'real final authority was not active');
          const rows = await db.exec("SELECT a.attempt_id, COUNT(r.digest) AS links FROM mapi_mint_attempt a LEFT JOIN mapi_access_receipt r ON r.attempt_id = a.attempt_id WHERE a.grant_id = ? AND a.kind = ? AND a.state = 'committed' GROUP BY a.attempt_id", grant.grant_id, kind);
          assert.equal(rows.length, 1, 'exactly one committed mint must be held');
          assert.equal(rows[0].links, 1, 'committed mint has no credential receipt'); attemptId = rows[0].attempt_id;
          const [access] = await db.exec('SELECT COUNT(*) AS n FROM mapi_access_receipt r JOIN hydra_oauth2_access h ON h.signature = r.digest AND h.request_id = r.grant_id AND h.active = 1 WHERE r.attempt_id = ? AND r.grant_id = ?', attemptId, grant.grant_id);
          assert.equal(access.n, 1, 'receipt did not identify the committed access row');
          assert.equal(await closed(grant), 0, 'grant closed before authority failure');
          if (failure === 'timeout') faultResponse = await pending;
        } finally { await gate.releasePostCommitGate(); }
        faultResponse ??= await pending;
        assert.equal(faultResponse.status, 503, `${kind} ${failure} returned ${faultResponse.status}`);
        assert.deepEqual(await faultResponse.json(), { error: 'temporarily_unavailable' });
        const [settled] = await db.exec('SELECT state FROM mapi_mint_attempt WHERE attempt_id = ?', attemptId);
        assert.equal(settled?.state, 'denied', 'faulted committed mint was not denied');
        assert.equal(await closed(grant), 1, 'faulted grant was not closed');
        const cleanupEnd = Date.now() + 30000;
        while (true) {
          const [job] = await db.exec('SELECT done FROM mapi_grant_cleanup WHERE grant_id = ?', grant.grant_id);
          assert.ok(job && [0, 1].includes(job.done), 'faulted grant cleanup missing');
          if (job.done === 1) break;
          if (Date.now() > cleanupEnd) throw Error('faulted grant cleanup did not complete');
          await new Promise(resolve => setTimeout(resolve, 50));
        }
        for (const table of ['hydra_oauth2_access', 'hydra_oauth2_refresh']) {
          const [remaining] = await db.exec(`SELECT COUNT(*) AS n FROM ${table} WHERE request_id = ?`, grant.grant_id);
          assert.equal(remaining.n, 0, `faulted grant retained ${table} rows`);
        }
        assert.equal(await closed(healthyGrant), 0, 'fault closed adjacent grant');
        response = await send(); assert.equal(response.status, 400, 'faulted credential could be reused');
        const retry = await response.json(); assert.equal(retry.error, 'invalid_grant');
        assert.equal(retry.access_token, undefined); assert.equal(retry.refresh_token, undefined); assert.equal(retry.id_token, undefined);
        console.log(`Post-commit ${kind} authority ${failure} denied its exact receipt and cleaned the grant.`);
      }
      // Hold an active final check after the real transaction, close its exact
      // grant through public revocation, then return the active authority result.
      const fenced = await mint(), fencedGrant = await binding(fenced.refresh_token);
      await gate.armPostCommitGate('pass');
      let completed = false, attemptId, elapsed;
      const pending = refresh(fenced.refresh_token).finally(() => { completed = true; });
      try {
        const end = Date.now() + 30000;
        while (!(await gate.gateArrived())) {
          if (Date.now() > end) throw Error('refresh did not reach authority proxy gate');
          await new Promise(resolve => setTimeout(resolve, 10));
        }
        assert.equal(await gate.gateObserved(), 'active');
        const rows = await db.exec("SELECT attempt_id FROM mapi_mint_attempt WHERE grant_id = ? AND kind = 'refresh' AND state = 'committed'", fencedGrant.grant_id);
        assert.equal(rows.length, 1, 'refresh mutation was not committed at the gate'); attemptId = rows[0].attempt_id;
        response = await revoke(fenced.refresh_token); await resultIs(response, 200, { empty: true });
        assert.equal(await closed(fencedGrant), 1, 'revocation did not close held grant');
        assert.equal(await closed(healthyGrant), 0, 'revocation closed adjacent grant');
        const [held] = await db.exec('SELECT state FROM mapi_mint_attempt WHERE attempt_id = ?', attemptId);
        assert.equal(held?.state, 'committed', 'held mint settled before authority result returned');
        assert.equal(completed, false, 'held token request completed before gate release');
      } finally { elapsed = await gate.releasePostCommitGate(); }
      assert.ok(Number.isFinite(elapsed) && elapsed < 2400, 'held authority check approached its three-second timeout');
      const withheld = await pending;
      assert.equal(withheld.status, 400, 'closed fence did not return invalid_grant');
      const denied = await withheld.json(); assert.equal(denied.error, 'invalid_grant'); assert.equal(denied.access_token, undefined); assert.equal(denied.refresh_token, undefined); assert.equal(denied.id_token, undefined);
      const [settled] = await db.exec('SELECT state FROM mapi_mint_attempt WHERE attempt_id = ?', attemptId);
      assert.equal(settled?.state, 'denied', 'closed fence did not deny the committed mint');
      console.log('Post-commit scoped revocation closed the fence before the active authority result returned; no token was released.');
      response = await refresh(healthy.refresh_token); assert.equal(response.status, 200, 'adjacent grant did not survive authority failures');
    }
    for (const kind of ['code', 'refresh']) for (const logoutMode of ['form', 'sdk']) {
      if (selectedLogoutCase && selectedLogoutCase !== `${kind}:${logoutMode}`) continue;
      cookies.clear();
      let grant, send;
      if (kind === 'refresh') {
        const token = await mint(); grant = await binding(token.refresh_token);
        send = () => refresh(token.refresh_token);
      } else {
        const code = await issueCode();
        const [row] = await db.exec('SELECT request_id FROM hydra_oauth2_code WHERE signature = ?', code.split('.').at(-1));
        assert.ok(row?.request_id, 'logout code has no stored grant');
        [grant] = await db.exec('SELECT grant_id, session_id, closed FROM mapi_grant_binding WHERE grant_id = ?', row.request_id);
        assert.ok(grant, 'logout code grant binding missing');
        const body = { grant_type: 'authorization_code', code, redirect_uri: redirect, code_verifier: verifier };
        send = () => app(`${prefix}/token`, { method: 'POST', form: true, basic, body });
      }
      const targetCookies = new Map(cookies);
      cookies.clear();
      const neighbor = await mint(), neighborGrant = await binding(neighbor.refresh_token);
      assert.notEqual(neighborGrant.session_id, grant.session_id, 'neighbor must have a distinct Nextgen session');
      cookies.clear(); for (const [name, value] of targetCookies) cookies.set(name, value);
      response = await app('/app'); assert.equal(response.status, 200);
      const csrf = (await response.text()).match(/name="csrf" value="([A-Za-z0-9_-]+)"/)?.[1]; assert.ok(csrf);
      const logout = value => logoutMode === 'form'
        ? app('/logout', { method: 'POST', form: true, body: { csrf: value } })
        : app(`/__nextgen/api/v1/sessions/me?project_id=${encodeURIComponent(projectId)}`, { method: 'DELETE', csrf: value });
      response = await logout('incorrect'); assert.equal(response.status, 403, 'invalid logout CSRF was accepted');
      assert.equal(await closed(grant), 0, 'invalid logout CSRF closed the grant');
      await gate.armPostCommitGate('pass');
      let completed = false, attemptId, elapsed;
      const pending = send().finally(() => { completed = true; });
      try {
        const end = Date.now() + 30000;
        while (!(await gate.gateArrived())) {
          if (Date.now() > end) throw Error('logout mint did not reach authority proxy gate');
          await new Promise(resolve => setTimeout(resolve, 10));
        }
        assert.equal(await gate.gateObserved(), 'active', 'real final authority was not active');
        const rows = await db.exec("SELECT a.attempt_id, COUNT(r.digest) AS links FROM mapi_mint_attempt a LEFT JOIN mapi_access_receipt r ON r.attempt_id = a.attempt_id WHERE a.grant_id = ? AND a.kind = ? AND a.state = 'committed' GROUP BY a.attempt_id", grant.grant_id, kind);
        assert.equal(rows.length, 1, 'logout mint did not hold exactly one committed receipt');
        assert.equal(rows[0].links, 1, 'logout mint has no matching access receipt'); attemptId = rows[0].attempt_id;
        response = await logout(csrf); assert.equal(response.status, logoutMode === 'form' ? 303 : 204);
        assert.equal(await closed(grant), 1, 'managed logout did not close the target grant');
        assert.equal(await closed(neighborGrant), 0, 'managed logout closed the separate session grant');
        const [held] = await db.exec('SELECT state FROM mapi_mint_attempt WHERE attempt_id = ?', attemptId);
        assert.equal(held?.state, 'committed', 'held mint settled before authority result returned');
        assert.equal(completed, false, 'held token request completed before gate release');
      } finally { elapsed = await gate.releasePostCommitGate(); }
      assert.ok(Number.isFinite(elapsed) && elapsed < 2400, 'logout authority check approached its three-second timeout');
      const withheld = await pending;
      assert.equal(withheld.status, 400, 'managed logout did not return invalid_grant');
      const denied = await withheld.json();
      assert.equal(denied.error, 'invalid_grant');
      assert.equal(denied.access_token, undefined); assert.equal(denied.refresh_token, undefined); assert.equal(denied.id_token, undefined);
      const [settled] = await db.exec('SELECT state FROM mapi_mint_attempt WHERE attempt_id = ?', attemptId);
      assert.equal(settled?.state, 'denied', 'logout did not deny the committed mint');
      cookies.clear(); for (const [name, value] of targetCookies) cookies.set(name, value);
      response = await app('/app'); assert.equal(response.status, 303, 'logged-out session remained active');
      response = await send(); assert.equal(response.status, 400, 'logged-out credential remained usable');
      const retry = await response.json(); assert.equal(retry.error, 'invalid_grant');
      assert.equal(retry.access_token, undefined); assert.equal(retry.refresh_token, undefined); assert.equal(retry.id_token, undefined);
      response = await refresh(neighbor.refresh_token); assert.equal(response.status, 200, 'separate session did not survive logout');
      console.log(`Post-commit ${kind} ${logoutMode} logout denied the receipt and preserved a separate session: HTTP ${withheld.status}, ${denied.error}.`);
    }
    console.log('Prebuilt issuer denied held post-commit responses and preserved neighboring grants.');
  } else if (process.env.MAPI_HYDRA_RESTART_TEST === '1') {
    const revoked = await mint(), live = await mint();
    const revokedGrant = await binding(revoked.refresh_token), liveGrant = await binding(live.refresh_token);
    assert.equal(revokedGrant.session_id, liveGrant.session_id);
    response = await revoke(revoked.refresh_token); await resultIs(response, 200, { empty: true });
    response = await app(`${prefix}/jwks`); assert.equal(response.status, 200);
    const keys = await response.json(); assert.ok(keys.keys?.length);
    const predecessorCode = predecessor || emulatedSchema || futureSchema ? await issueCode() : null;
    if (predecessorCode) {
      const [row] = await db.exec('SELECT request_id FROM hydra_oauth2_code WHERE signature = ?', predecessorCode.split('.').at(-1));
      assert.ok(row?.request_id, 'predecessor authorization code was not persisted');
    }
    const schemaBefore = (await db.exec('SELECT version FROM mapi_schema_version ORDER BY version')).map(row => row.version);
    assert.deepEqual(schemaBefore, [1, 2, 3], 'unexpected predecessor schema');
    // Compare definitions as well as version markers. Exclude SQLite's own
    // autoindexes, whose definitions are represented by their CREATE TABLE.
    const schemaQuery = "SELECT type, name, tbl_name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name";
    const schemaRows = rows => rows.map(row => [row.type, row.name, row.tbl_name, row.sql]);
    const originalDefinitions = emulatedSchema ? schemaRows(await db.exec(schemaQuery)) : null;
    if (originalDefinitions) assert.ok(originalDefinitions.length > 0, 'empty issuer schema');
    const firstSession = new Map(cookies);
    let migrationSnapshot, futureSnapshot;
    async function restart(emulate = false, settleMigrationFault = false, futurePhase = '') {
      await bounded(mf.dispose(), 'stop persisted service pair', 120000);
      if (emulate || settleMigrationFault || futurePhase) {
        // Alter only the disposable, stopped test database. This emulates an
        // earlier schema; it is not evidence of an earlier release binary.
        const matches = [];
        for (const entry of await readdir(resolve(dir, 'persistent-state'), { recursive: true, withFileTypes: true })) {
          if (!entry.name.endsWith('.sqlite')) continue;
          const path = resolve(entry.parentPath, entry.name), inspect = new DatabaseSync(path, { readOnly: true });
          try {
            if (inspect.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='mapi_issuer_identity'").get() &&
                inspect.prepare('SELECT 1 FROM mapi_issuer_identity WHERE issuer = ?').get(issuerURL)) matches.push(path);
          }
          finally { inspect.close(); }
        }
        assert.equal(matches.length, 1, 'expected one disposable issuer database');
        const offline = new DatabaseSync(matches[0]);
        const snapshot = () => ({
          versions: offline.prepare('SELECT version FROM mapi_schema_version ORDER BY version').all().map(row => row.version),
          definitions: schemaRows(offline.prepare(schemaQuery).all()),
          indexes: offline.prepare("SELECT name FROM sqlite_master WHERE type='index' AND name LIKE 'mapi_hydra_oauth2_%_request_id' ORDER BY name").all().map(row => row.name),
          accessTable: !!offline.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='mapi_access_receipt'").get(),
          codes: offline.prepare('SELECT COUNT(*) AS n FROM hydra_oauth2_code').get().n,
          grants: offline.prepare('SELECT COUNT(*) AS n FROM mapi_grant_binding').get().n,
        });
        const snapshotRecovery = () => {
          const cutoff = offline.prepare('SELECT cutoff FROM mapi_mint_recovery WHERE id = 1').get().cutoff;
          const attempts = offline.prepare('SELECT rowid, attempt_id, grant_id, epoch, state FROM mapi_mint_attempt ORDER BY rowid').all();
          const cleanup = offline.prepare('SELECT grant_id, epoch, done FROM mapi_grant_cleanup ORDER BY grant_id, epoch').all();
          const grants = offline.prepare('SELECT grant_id, epoch, closed FROM mapi_grant_binding ORDER BY grant_id').all();
          return { ...snapshot(), cutoff, attemptsSha256: digest(JSON.stringify(attempts)), cleanupSha256: digest(JSON.stringify(cleanup)),
            grantsSha256: digest(JSON.stringify(grants)), maxAttemptRowid: attempts.reduce((max, row) => Math.max(max, row.rowid), 0) };
        };
        try {
          offline.exec('BEGIN IMMEDIATE');
          if (futurePhase === 'set') {
            assert.deepEqual(snapshot().versions, [1, 2, 3]);
            offline.exec('INSERT INTO mapi_schema_version VALUES (4)');
            futureSnapshot = snapshotRecovery();
            assert.ok(futureSnapshot.maxAttemptRowid > futureSnapshot.cutoff, 'future-schema test needs a recovery cutoff that would otherwise advance');
          } else if (futurePhase === 'clear') {
            assert.deepEqual(snapshotRecovery(), futureSnapshot, 'unsupported schema changed recovery or grant state');
            offline.exec('DELETE FROM mapi_schema_version WHERE version = 4');
          } else if (emulate) {
            assert.deepEqual(offline.prepare('SELECT version FROM mapi_schema_version ORDER BY version').all().map(row => row.version), [1, 2, 3]);
            offline.exec('DROP TABLE mapi_access_receipt');
            if (emulatedSchema === '1') {
              for (const table of ['hydra_oauth2_code', 'hydra_oauth2_pkce', 'hydra_oauth2_oidc']) offline.exec(`DROP INDEX mapi_${table}_request_id`);
              offline.exec('DELETE FROM mapi_schema_version WHERE version IN (2, 3)');
            } else offline.exec('DELETE FROM mapi_schema_version WHERE version = 3');
            if (migrationFault) {
              const targetVersion = Number(emulatedSchema) + 1;
              offline.exec(`CREATE TRIGGER fixture_fail_migration BEFORE INSERT ON mapi_schema_version WHEN NEW.version = ${targetVersion} BEGIN SELECT RAISE(ABORT, 'fixture migration failure'); END`);
              migrationSnapshot = snapshot();
            }
          } else {
            assert.ok(offline.prepare("SELECT 1 FROM sqlite_master WHERE type='trigger' AND name='fixture_fail_migration'").get(), 'migration fault was missing');
            assert.deepEqual(snapshot(), migrationSnapshot, 'failed migration did not roll back its schema and preserve grants');
            offline.exec('DROP TRIGGER fixture_fail_migration');
          }
          offline.exec('COMMIT');
        } finally { offline.close(); }
        if (emulate) console.log(`Emulated schema v${emulatedSchema} offline in disposable persisted state.`);
        if (settleMigrationFault) console.log(`Failed v${Number(emulatedSchema) + 1} migration rolled back after workerd stopped; retry is enabled.`);
        if (futurePhase === 'set') console.log('Emulated a future schema in disposable persisted state.');
        if (futurePhase === 'clear') console.log('Future-schema rejection preserved recovery cutoff, attempts, cleanup and grants across restart.');
      }
      if (usingPredecessor) { usingPredecessor = false; console.log('Replaced both predecessor Workers with the measured candidate over the same local storage.'); }
      mf = new Miniflare(workerOptions());
      await bounded(mf.getWorker(appName), 'restart Nextgen Worker', 120000);
      await bounded(mf.getWorker(issuerName), 'restart issuer Worker', 120000);
      if (futurePhase !== 'set') db = await mf.unsafeGetDurableObjectStorage(issuerName, 'Issuer', { name: issuerURL });
    }
    await restart(!!emulatedSchema, false, futureSchema ? 'set' : '');
    if (futureSchema) {
      response = await app(`${prefix}/jwks`);
      assert.ok(response.status >= 500, `future schema unexpectedly served JWKS: ${response.status}`);
      await response.body?.cancel();
      response = await app(`${prefix}/token`, { method: 'POST', form: true, basic,
        body: { grant_type: 'authorization_code', code: predecessorCode, redirect_uri: redirect, code_verifier: verifier } });
      assert.ok(response.status >= 500, `future schema unexpectedly exchanged a code: ${response.status}`);
      assert.doesNotMatch(await response.text(), /"(?:access_token|refresh_token|id_token)"\s*:/, 'future schema exposed token fields');
      await restart(false, false, 'clear');
    }
    if (emulatedSchema) {
      assert.deepEqual((await db.exec('SELECT version FROM mapi_schema_version ORDER BY version')).map(row => row.version), Array.from({ length: Number(emulatedSchema) }, (_, i) => i + 1));
      if (migrationFault) {
        response = await app(`${prefix}/jwks`);
        assert.ok(response.status >= 500, `failed migration unexpectedly served JWKS: ${response.status}`);
        await response.body?.cancel();
        const failedExchange = { grant_type: 'authorization_code', code: predecessorCode, redirect_uri: redirect, code_verifier: verifier };
        response = await app(`${prefix}/token`, { method: 'POST', form: true, basic, body: failedExchange });
        assert.ok(response.status >= 500, `failed migration unexpectedly exchanged a code: ${response.status}`);
        const denied = await response.text();
        assert.doesNotMatch(denied, /"(?:access_token|refresh_token|id_token)"\s*:/, 'failed migration exposed token fields');
        await restart(false, true);
        assert.deepEqual((await db.exec('SELECT version FROM mapi_schema_version ORDER BY version')).map(row => row.version), Array.from({ length: Number(emulatedSchema) }, (_, i) => i + 1));
      }
      response = await app(`${prefix}/jwks`); assert.equal(response.status, 200, 'candidate failed to initialize migrated issuer');
      const upgradedDefinitions = schemaRows(await db.exec(schemaQuery));
      assert.deepEqual(upgradedDefinitions, originalDefinitions, 'upgraded issuer schema definitions differ from original v3');
      console.log(`Upgraded issuer schema definitions match original v3: ${originalDefinitions.length} objects, SHA-256 ${digest(JSON.stringify(originalDefinitions))}.`);
    }
    assert.deepEqual((await db.exec('SELECT version FROM mapi_schema_version ORDER BY version')).map(row => row.version), schemaBefore, 'schema history changed during replacement');
    assert.equal(await closed(revokedGrant), 1); assert.equal(await closed(liveGrant), 0);
    response = await app(`${prefix}/jwks`); assert.equal(response.status, 200); assert.deepEqual(await response.json(), keys, 'issuer signing keys changed after restart');
    response = await app('/app'); assert.equal(response.status, 200, 'Nextgen session lost after restart');
    if (predecessorCode) {
      const body = { grant_type: 'authorization_code', code: predecessorCode, redirect_uri: redirect, code_verifier: verifier };
      response = await app(`${prefix}/token`, { method: 'POST', form: true, basic, body });
      assert.equal(response.status, 200, 'predecessor S256 code failed after replacement');
      const token = await response.json(); assert.ok(token.access_token && token.refresh_token);
      response = await app(`${prefix}/token`, { method: 'POST', form: true, basic, body });
      assert.equal(response.status, 400, 'predecessor code replay succeeded after replacement');
      assert.equal((await response.json()).error, 'invalid_grant');
    }
    response = await refresh(revoked.refresh_token); assert.equal(response.status, 400, 'revoked refresh survived restart');
    response = await refresh(live.refresh_token); assert.equal(response.status, 200, 'live refresh failed after restart');
    const rotated = await response.json(); assert.ok(rotated.refresh_token);
    cookies.clear();
    const neighbor = await mint(), neighborGrant = await binding(neighbor.refresh_token);
    assert.notEqual(neighborGrant.session_id, liveGrant.session_id, 'neighbor must have a distinct session');
    cookies.clear(); for (const [name, value] of firstSession) cookies.set(name, value);
    response = await app('/app'); assert.equal(response.status, 200);
    const csrf = (await response.text()).match(/name="csrf" value="([A-Za-z0-9_-]+)"/)?.[1]; assert.ok(csrf);
    response = await app('/logout', { method: 'POST', form: true, body: { csrf } }); assert.equal(response.status, 303);
    assert.equal(await closed(liveGrant), 1); assert.equal(await closed(neighborGrant), 0);
    // Retry with the original cookie after restart, rather than proving only
    // that logout cleared the test client's cookie jar.
    cookies.clear(); for (const [name, value] of firstSession) cookies.set(name, value);
    await restart();
    response = await app('/app'); assert.equal(response.status, 303, 'logged-out Nextgen session revived after restart');
    response = await refresh(rotated.refresh_token); assert.equal(response.status, 400, 'logged-out refresh revived after restart');
    response = await refresh(neighbor.refresh_token); assert.equal(response.status, 200, 'separate session lost after restart');
    assert.equal(await closed(liveGrant), 1); assert.equal(await closed(neighborGrant), 0);
    console.log(emulatedSchema ? `Exact prebuilt candidate upgraded emulated schema v${emulatedSchema} and preserved the S256 code, live and revoked grants, signing keys and sessions across restarts.` : predecessor ? 'Predecessor-to-candidate replacement and another workerd restart preserved Nextgen sessions, signing keys, scoped revocation and managed logout.' : 'Two full workerd restarts preserved Nextgen sessions, signing keys, scoped revocation and managed logout.');
  } else {
    const n = Number(process.env.MAPI_HYDRA_REVOKE_GRANTS ?? 128);
    assert.ok(Number.isSafeInteger(n) && n >= 1 && n <= 256, 'grant count must be 1..256');
    const grants = [];
    for (let i = 0; i < n; i++) {
      const token = await mint(); const grant = await binding(token.refresh_token);
      assert.equal(grant.session_id, firstGrant.session_id);
      grants.push({ token, grant });
      if ((i + 1) % 25 === 0) console.log(`Created ${i + 1} independent grants in the same real Nextgen session.`);
    }
    assert.equal(new Set(grants.map(item => item.grant.grant_id)).size, n);
    const target = grants[Math.floor(n / 2)];
    response = await revoke(target.token.refresh_token); await resultIs(response, 200, { empty: true });
    assert.equal(await closed(target.grant), 1);
    for (const item of grants) if (item !== target) assert.equal(await closed(item.grant), 0);
    const cleanupDeadline = Date.now() + 30000;
    while (true) {
      const [job] = await db.exec('SELECT done FROM mapi_grant_cleanup WHERE grant_id = ?', target.grant.grant_id);
      if (job?.done === 1) break;
      if (Date.now() > cleanupDeadline) throw Error('targeted cleanup did not finish');
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    for (const table of ['hydra_oauth2_access', 'hydra_oauth2_refresh']) {
      const [targetRows] = await db.exec(`SELECT COUNT(*) AS n FROM ${table} WHERE request_id = ?`, target.grant.grant_id);
      assert.equal(targetRows.n, 0, `target ${table} rows were not cleaned`);
      const [neighborRows] = await db.exec(`SELECT COUNT(*) AS n FROM ${table} t JOIN mapi_grant_binding g ON g.grant_id = t.request_id WHERE g.session_id = ? AND g.closed = 0`, firstGrant.session_id);
      assert.ok(neighborRows.n >= n - 1, `targeted cleanup removed unrelated ${table} rows`);
    }
    if (n > 1) {
      response = await refresh(grants[0] === target ? grants[1].token.refresh_token : grants[0].token.refresh_token);
      assert.equal(response.status, 200, 'adjacent grant failed after scoped revocation');
    }
    response = await refresh(target.token.refresh_token); assert.equal(response.status, 400);
    console.log(`Scoped revocation verified against ${n} independent grants${n < 101 ? ' (smoke count only)' : ''}.`);
  }
  assert.deepEqual(await sourceFingerprint(), sources, 'source files changed during the test; rerun against a stable candidate');
  if (prebuilt) {
    assert.equal(digest(await readFile(process.env.MAPI_HYDRA_CANDIDATE_MANIFEST)), prebuiltManifestHash, 'candidate manifest changed during test');
    for (const [path, label] of [['worker/generated/nextgen.wasm', 'Nextgen Wasm'], ['worker/generated/baseline.json', 'Nextgen baseline'], ['.mapi/hydra-issuer/issuer.wasm', 'Issuer Wasm'], ['src/workers/hydra-issuer/wrangler.app-isolated.jsonc', 'App config'], ['src/workers/hydra-issuer/wrangler.jsonc', 'Issuer config']]) {
      assert.equal(digest(await readFile(resolve(prebuilt, path))), prebuiltManifest.artifacts[label], `${label} changed during test`);
    }
    assert.equal(digest(await readFile('scripts/prepare-hydra-qualification.mjs')), prebuiltManifest.inputs.qualificationPreparationSha256, 'preparation script changed during test');
    if (authorityProxy) assert.equal(digest(await readFile(proxyScript)), sources.authorityProxy, 'loaded authority proxy changed during test');
    for (const label of ['app', 'issuer']) for (const [name, expected] of Object.entries(prebuiltManifest.packages[label].modules)) {
      assert.equal(digest(await readFile(resolve(prebuilt, `bundle-${label}`, name))), expected, `${label} source module changed during test`);
      assert.equal(digest(await readFile(resolve(dir, name))), expected, `${label} loaded module changed during test`);
    }
    if (predecessor) {
      assert.equal(digest(await readFile(predecessorManifestPath)), predecessorManifestHash, 'predecessor manifest changed during test');
      for (const [path, label] of [['src/workers/hydra-issuer/wrangler.app-isolated.jsonc', 'App config'], ['src/workers/hydra-issuer/wrangler.jsonc', 'Issuer config']]) {
        assert.equal(digest(await readFile(resolve(predecessor, path))), predecessorManifest.artifacts[label], `predecessor ${label} changed during test`);
      }
      for (const label of ['app', 'issuer']) for (const [name, expected] of Object.entries(predecessorManifest.packages[label].modules)) {
        assert.equal(digest(await readFile(resolve(predecessor, `bundle-${label}`, name))), expected, `predecessor ${label} source module changed during test`);
        assert.equal(digest(await readFile(resolve(predecessorDir, name))), expected, `predecessor ${label} loaded module changed during test`);
      }
    }
  }
  console.log('Revocation checks passed in local workerd.');
} finally {
  if (mf) await bounded(mf.dispose(), 'workerd shutdown', 10000, false);
  await rm(dir, { recursive: true, force: true });
}

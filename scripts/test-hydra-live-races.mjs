import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, randomBytes, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { isAbsolute, resolve } from 'node:path';
import { build } from 'esbuild';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { treeDigest } from '../src/workers/hydra-issuer/candidate-manifest.mjs';
import { nextgenTestInputs } from './hydra-test-inputs.mjs';
import { loadPrebuiltFixture } from './hydra-prebuilt-fixture.mjs';

// A supplied directory is an optional already-built fixture. Otherwise build
// everything in a disposable directory, never replacing ignored user inputs.
const prebuilt = process.env.MAPI_HYDRA_PREBUILT_PAIR;
if (prebuilt && (!isAbsolute(prebuilt) || !isAbsolute(process.env.MAPI_HYDRA_CANDIDATE_MANIFEST ?? ''))) throw Error('prebuilt mode requires an absolute pair and manifest');
const supplied = prebuilt ?? process.env.MAPI_HYDRA_TEST_INPUT_DIR;
const dir = await mkdtemp(resolve(tmpdir(), 'mapi-hydra-live-races-'));
const inputs = supplied ? resolve(supplied) : dir;
let mf;
const deadline = Date.now() + 900000;
async function bounded(promise, label, timeout = 60000, useDeadline = true) {
  if (useDeadline) timeout = Math.min(timeout, deadline - Date.now());
  if (timeout <= 0) throw new Error('fixture exceeded its 900000ms overall deadline');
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
    test: digest(await readFile('scripts/test-hydra-live-races.mjs')),
    fixtureInputs: digest(await readFile('scripts/hydra-test-inputs.mjs')),
    prebuiltHelper: digest(await readFile('scripts/hydra-prebuilt-fixture.mjs')),
  });
  const sources = await sourceFingerprint();
  console.log(`Source SHA-256: issuer tree ${sources.issuerTree}, app tree ${sources.appTree}, test ${sources.test}, fixture inputs ${sources.fixtureInputs}`);
  const [nextgenHash, baselineHash, issuerHash] = await Promise.all([wasm, baseline, issuerWasm].map(async path => digest(await readFile(path))));
  console.log(`Test inputs SHA-256: Nextgen Wasm ${nextgenHash}, baseline ${baselineHash}, issuer Wasm ${issuerHash}`);
  let nextgenScript, issuerScript, loaded;
  if (prebuilt) {
    loaded = await loadPrebuiltFixture(prebuilt, process.env.MAPI_HYDRA_CANDIDATE_MANIFEST, dir);
    nextgenScript = loaded.scripts.app; issuerScript = loaded.scripts.issuer;
    console.log(`Prebuilt qualification manifest SHA-256: ${loaded.manifestHash}; exact app and issuer modules copied and verified.`);
  } else {
    const nextgenRedirect = nextgenTestInputs({ wasm, baseline });
    const issuerRedirect = { name: 'issuer-test-input', setup(build) {
      build.onResolve({ filter: /\.mapi\/hydra-issuer\/issuer\.wasm$/ }, () => ({ path: issuerWasm }));
    } };
    const common = { bundle: true, format: 'esm', target: 'es2022', platform: 'neutral', external: ['cloudflare:*'], loader: { '.wasm': 'copy' }, logLevel: 'silent' };
    nextgenScript = resolve(dir, 'nextgen.js'); issuerScript = resolve(dir, 'issuer.js');
    await Promise.all([
      build({ ...common, entryPoints: ['worker/app.js'], outfile: nextgenScript, plugins: [nextgenRedirect] }),
      build({ ...common, entryPoints: ['src/workers/hydra-issuer/worker.js'], outfile: issuerScript, plugins: [issuerRedirect] }),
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
  const wasmModules = (await readdir(dir)).filter(name => name.endsWith('.wasm')).map(name => ({ type: 'CompiledWasm', path: resolve(dir, name) }));
  const modules = (scriptPath, label) => ({ modulesRoot: dir, modules: [{ type: 'ESModule', path: scriptPath }, ...(prebuilt ? loaded.modules[label] : wasmModules)] });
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
    const appConfig = JSON.parse(await readFile(prebuilt ? resolve(prebuilt, 'src/workers/hydra-issuer/wrangler.app-isolated.jsonc') : 'src/workers/hydra-issuer/wrangler.app-isolated.jsonc', 'utf8'));
    const issuerConfig = JSON.parse(await readFile(prebuilt ? resolve(prebuilt, 'src/workers/hydra-issuer/wrangler.jsonc') : 'src/workers/hydra-issuer/wrangler.jsonc', 'utf8'));
    const app = appConfig.env.staging, engine = issuerConfig.env.staging;
    assert.equal(app.vars.MAPI_HYDRA_ENABLED, prebuilt ? '1' : '0', 'unexpected app gate');
    assert.equal(engine.vars.MAPI_HYDRA_CANDIDATE_ENABLED, prebuilt ? '1' : '0', 'unexpected issuer gate');
    if (prebuilt) assert.equal(app.vars.MAPI_APP_ORIGIN, loaded.manifest.inputs.qualificationOrigin);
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
  const workerOptions = () => convertV4MiniflareOptions({ unsafeInspectDurableObjects: true, workers: [
    { name: appName, compatibilityDate: date, ...modules(nextgenScript, 'app'), durableObjects: appDO, serviceBindings: appService, bindings: { ...appVars, MAPI_APP_ORIGIN: 'https://issuer-a.example', MAPI_HYDRA_ENABLED: '1', MAPI_LOCAL_TEST: '1', MAPI_OPERATOR_TOKEN: operator, MAPI_MASTER_KEY: Buffer.from(JSON.stringify({ id: 'master-key.pem', pem: privateKey })).toString('base64') } },
    { name: issuerName, compatibilityDate: date, ...modules(issuerScript, 'issuer'), durableObjects: issuerDO, serviceBindings: issuerService, bindings: { ...issuerVars, MAPI_HYDRA_CANDIDATE_ENABLED: '1', HYDRA_SYSTEM_SECRET: 'fixture-system-secret-0123456789abcdef', HYDRA_COOKIE_SECRET: 'fixture-cookie-secret-0123456789abcdef' } },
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
  async function app(path, { method = 'GET', body, rawBody, form = false, auth = false, basic, origin = originA } = {}) {
    const headers = {};
    if (auth) headers.authorization = `Bearer ${auth === true ? operator : auth}`;
    if (basic) headers.authorization = `Basic ${Buffer.from(`${encodeURIComponent(basic[0])}:${encodeURIComponent(basic[1])}`).toString('base64')}`;
    if (cookies.size) headers.cookie = [...cookies].map(([name, value]) => `${name}=${value}`).join('; ');
    if (body || rawBody !== undefined) headers['content-type'] = form ? 'application/x-www-form-urlencoded' : 'application/json';
    if (form) headers.origin = origin;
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
  console.log('Following public login and consent redirects.');
  response = await app(`${prefix}/authorize?${query}`);
  assert.ok([302, 303].includes(response.status), `authorize returned ${response.status}`);
  let path = location(response); assert.equal(typeof path, 'string');
  let loginURL = new URL(path, originA);
  assert.equal(loginURL.pathname, `${prefix}/phase0/login`);
  const loginChallenge = loginURL.searchParams.get('login_challenge'); assert.ok(loginChallenge);
  const loginCookiePattern = new RegExp(`^${cookiePrefix}_login_csrf_[0-9]+$`);
  console.log('Hydra cookie names after authorization:', [...cookies.keys()].filter(name => name.startsWith('ory_hydra_')).join(', '));
  assert.ok([...cookies.keys()].some(name => loginCookiePattern.test(name)), 'issuer-scoped login CSRF cookie missing');
  response = await app(path); assert.equal(response.status, 200);
  assert.ok((await response.text()).includes(`post-sign-in-url="${prefix}/phase0/continue?challenge=${loginChallenge}"`), 'login page has wrong continuation');
  // The fixture uses the real Nextgen password form; it does not run the SDK UI.
  response = await app('/login', { method: 'POST', form: true, body: { email, password } });
  assert.equal(response.status, 303);
  assert.ok(cookies.has('__Host-zitadel_session'), 'Nextgen session cookie missing');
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
  console.log('Hydra cookie names after login:', [...cookies.keys()].filter(name => name.startsWith('ory_hydra_')).join(', '));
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
  const code = await issueCode();
  console.log('Exchanging S256 code through public ingress.');
  const exchange = { grant_type: 'authorization_code', code, redirect_uri: redirect, code_verifier: verifier };
  response = await app(`${prefix}/token`, { method: 'POST', form: true, basic: [clientId, foreign.clientSecret], body: exchange });
  assert.notEqual(response.status, 200, 'foreign issuer secret accepted');
  response = await app(`${prefix}/token`, { method: 'POST', form: true, basic: [clientId, clientSecret], body: exchange });
  assert.equal(response.status, 200, `token endpoint returned ${response.status}`);
  let tokens = await response.json(); assert.ok(tokens.access_token && tokens.refresh_token);
  response = await app(`${prefix}/admin/oauth2/introspect`, { method: 'POST', form: true, body: { token: tokens.access_token } });
  assert.equal(response.status, 404, 'private Admin path was publicly reachable');
  // Remove only the issuer's private authority binding, retaining the real
  // app/issuer Workers and SQLite state. This is an injected local outage.
  const counts = async () => {
    const db = await mf.unsafeGetDurableObjectStorage(issuerName, 'Issuer', { name: issuerURL });
    // Compare credential and receipt row content without printing signatures or
    // session IDs, even on an assertion failure.
    const rows = await Promise.all([
      db.exec('SELECT signature, active, first_used_at, used_times, access_token_signature FROM hydra_oauth2_refresh ORDER BY signature'),
      db.exec('SELECT signature, active FROM hydra_oauth2_access ORDER BY signature'),
      db.exec('SELECT attempt_id, grant_id, kind, epoch, state FROM mapi_mint_attempt ORDER BY attempt_id'),
      db.exec('SELECT grant_id, epoch, closed FROM mapi_grant_binding ORDER BY grant_id'),
    ]);
    return {
      access: await db.exec('SELECT COUNT(*) AS n FROM hydra_oauth2_access WHERE active = 1'),
      refresh: await db.exec('SELECT COUNT(*) AS n FROM hydra_oauth2_refresh WHERE active = 1'),
      attempts: await db.exec("SELECT state, COUNT(*) AS n FROM mapi_mint_attempt WHERE kind = 'refresh' GROUP BY state ORDER BY state"),
      digest: digest(Buffer.from(JSON.stringify(rows))),
    };
  };
  const beforeOutage = await counts();
  issuerService = {};
  await bounded(mf.setOptions(workerOptions()), 'disable authority binding', 120000);
  response = await app(`${prefix}/token`, { method: 'POST', form: true, basic: [clientId, clientSecret], body: { grant_type: 'refresh_token', refresh_token: tokens.refresh_token } });
  assert.equal(response.status, 503, `unavailable authority returned ${response.status}`);
  const unavailable = await response.json();
  assert.equal(unavailable.error, 'temporarily_unavailable');
  assert.equal(unavailable.access_token, undefined); assert.equal(unavailable.refresh_token, undefined);
  assert.deepEqual(await counts(), beforeOutage, 'unavailable authority changed credentials or refresh attempts');
  issuerService = { HYDRA_SESSION_AUTHORITY: named(appName, 'HydraSessionAuthority') };
  await bounded(mf.setOptions(workerOptions()), 'restore authority binding', 120000);
  response = await app(`${prefix}/token`, { method: 'POST', form: true, basic: [clientId, clientSecret], body: { grant_type: 'refresh_token', refresh_token: tokens.refresh_token } });
  assert.equal(response.status, 200, `refresh after authority recovery returned ${response.status}`);
  tokens = await response.json(); assert.ok(tokens.access_token && tokens.refresh_token);
  console.log('Recovered live authority after token-free injected outage.');

  // Real Nextgen session authority and the real issuer execute all competing
  // requests. Reuse quarantines the exact chain; no later refresh may win.
  const refreshBody = { grant_type: 'refresh_token', refresh_token: tokens.refresh_token };
  const raceDB = await mf.unsafeGetDurableObjectStorage(issuerName, 'Issuer', { name: issuerURL });
  const [raceToken] = await raceDB.exec('SELECT request_id FROM hydra_oauth2_refresh WHERE signature = ?', tokens.refresh_token.split('.').at(-1));
  assert.ok(raceToken?.request_id, 'missing active refresh grant');
  const priorAttempts = new Set((await raceDB.exec("SELECT attempt_id FROM mapi_mint_attempt WHERE grant_id = ? AND kind = 'refresh'", raceToken.request_id)).map(row => row.attempt_id));
  const raced = await Promise.all(Array.from({ length: 8 }, () => app(`${prefix}/token`, { method: 'POST', form: true, basic: [clientId, clientSecret], body: refreshBody })));
  const outcomes = await Promise.all(raced.map(async (result) => ({ status: result.status, body: await result.json() })));
  const winners = outcomes.filter(result => result.status === 200);
  assert.ok(winners.length <= 1, `refresh race released multiple responses; statuses ${outcomes.map(x => x.status)}`);
  assert.ok(outcomes.filter(result => result.status === 503).length <= (winners.length ? 0 : 1),
    `only a withheld committed response may be unavailable; statuses ${outcomes.map(x => x.status)}`);
  if (winners.length) assert.ok(winners[0].body.access_token && winners[0].body.refresh_token);
  for (const result of outcomes.filter(result => result.status !== 200)) {
    assert.ok([400, 503].includes(result.status));
    assert.equal(result.body.error, result.status === 400 ? 'invalid_grant' : 'temporarily_unavailable');
    assert.equal(result.body.access_token, undefined); assert.equal(result.body.refresh_token, undefined);
  }
  const [raceGrant] = await raceDB.exec('SELECT closed FROM mapi_grant_binding WHERE grant_id = ?', raceToken.request_id);
  assert.equal(raceGrant?.closed, 1, 'authenticated reuse did not close the exact grant');
  const newAttempts = (await raceDB.exec("SELECT attempt_id, state FROM mapi_mint_attempt WHERE grant_id = ? AND kind = 'refresh'", raceToken.request_id)).filter(row => !priorAttempts.has(row.attempt_id));
  assert.equal(newAttempts.filter(row => row.state === 'released').length, winners.length, 'release receipts do not match responses');
  assert.equal(newAttempts.filter(row => row.state === 'released' || row.state === 'denied').length, 1, 'race did not settle exactly one successful mutation');
  assert.ok(newAttempts.every(row => ['released', 'denied', 'cancelled'].includes(row.state)), 'race left an unsettled attempt');
  if (winners.length) {
    response = await app(`${prefix}/token`, { method: 'POST', form: true, basic: [clientId, clientSecret], body: { grant_type: 'refresh_token', refresh_token: winners[0].body.refresh_token } });
    assert.equal(response.status, 400, 'refresh reuse did not close the winning token chain');
    const deniedReuse = await response.json(); assert.equal(deniedReuse.access_token, undefined); assert.equal(deniedReuse.refresh_token, undefined);
  }
  console.log(`Eight concurrent live-authority refreshes produced ${winners.length} release and settled one mutation; reuse closed the grant.`);

  // A fresh authoritative session and grant are used for the concurrent
  // logout test, so the previous reuse quarantine cannot explain its result.
  cookies.clear();
  const logoutCode = await issueCode();
  response = await app(`${prefix}/token`, { method: 'POST', form: true, basic: [clientId, clientSecret], body: { grant_type: 'authorization_code', code: logoutCode, redirect_uri: redirect, code_verifier: verifier } });
  assert.equal(response.status, 200, `fresh code exchange returned ${response.status}`);
  const logoutTokens = await response.json(); assert.ok(logoutTokens.refresh_token);
  // Create an adjacent grant for the same user/client in a different real
  // Nextgen session. Its refresh must survive logout of the first session.
  const logoutCookies = new Map(cookies);
  cookies.clear();
  const neighborCode = await issueCode();
  assert.notEqual(cookies.get('__Host-zitadel_session'), logoutCookies.get('__Host-zitadel_session'), 'neighbor must use a distinct Nextgen session');
  response = await app(`${prefix}/token`, { method: 'POST', form: true, basic: [clientId, clientSecret], body: { grant_type: 'authorization_code', code: neighborCode, redirect_uri: redirect, code_verifier: verifier } });
  assert.equal(response.status, 200, `neighbor code exchange returned ${response.status}`);
  const neighbor = await response.json(); assert.ok(neighbor.refresh_token);
  cookies.clear();
  for (const [name, value] of logoutCookies) cookies.set(name, value);
  response = await app('/app'); assert.equal(response.status, 200);
  const csrf = (await response.text()).match(/name="csrf" value="([A-Za-z0-9_-]+)"/)?.[1]; assert.ok(csrf);
  const [logout, competingRefresh] = await Promise.all([
    app('/logout', { method: 'POST', form: true, body: { csrf } }),
    app(`${prefix}/token`, { method: 'POST', form: true, basic: [clientId, clientSecret], body: { grant_type: 'refresh_token', refresh_token: logoutTokens.refresh_token } }),
  ]);
  assert.equal(logout.status, 303, `concurrent logout returned ${logout.status}`);
  const during = await competingRefresh.json();
  assert.ok([200, 400, 503].includes(competingRefresh.status));
  if (competingRefresh.status !== 200) { assert.equal(during.access_token, undefined); assert.equal(during.refresh_token, undefined); }
  const afterToken = during.refresh_token ?? logoutTokens.refresh_token;
  response = await app(`${prefix}/token`, { method: 'POST', form: true, basic: [clientId, clientSecret], body: { grant_type: 'refresh_token', refresh_token: afterToken } });
  assert.equal(response.status, 400, `post-logout refresh returned ${response.status}`);
  const denied = await response.json(); assert.equal(denied.error, 'invalid_grant'); assert.equal(denied.access_token, undefined); assert.equal(denied.refresh_token, undefined);
  response = await app(`${prefix}/token`, { method: 'POST', form: true, basic: [clientId, clientSecret], body: { grant_type: 'refresh_token', refresh_token: neighbor.refresh_token } });
  assert.equal(response.status, 200, `adjacent session refresh returned ${response.status}`);
  const neighborRotated = await response.json(); assert.ok(neighborRotated.access_token && neighborRotated.refresh_token);
  console.log(`Concurrent refresh/logout status ${competingRefresh.status}; revoked refresh was denied and the adjacent session rotated.`);
  assert.deepEqual(await sourceFingerprint(), sources, 'source files changed during the test; rerun against a stable candidate');
  if (loaded) await loaded.checkFinal();
  console.log('Live Nextgen authority, refresh race, injected outage and concurrent logout checks passed in local workerd.');
} finally {
  if (mf) await bounded(mf.dispose(), 'workerd shutdown', 10000, false);
  await rm(dir, { recursive: true, force: true });
}

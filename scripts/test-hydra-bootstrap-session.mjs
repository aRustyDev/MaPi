// Hosted synthetic bootstrap test. Creates one persistent project and user;
// no deletion API exists. Never log responses, secrets, credentials or cookies.
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { readFile, realpath, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, isAbsolute, resolve } from 'node:path';
import { assertMatchingCandidate } from '../src/workers/hydra-issuer/candidate-manifest.mjs';
import { bootstrapTarget, checkBootstrap } from './hydra-bootstrap-provenance.mjs';
import { exerciseBootstrapBrowser } from './hydra-bootstrap-session-browser.mjs';

const require = createRequire(import.meta.url);
let browser, api, phase = 'configuration';
try {
  const env = process.env, pair = await realpath(env.MAPI_HYDRA_TEST_PAIR_DIR), prebuilt = await realpath(env.MAPI_HYDRA_PREBUILT_DIR);
  const paths = [env.MAPI_HYDRA_CANDIDATE_MANIFEST, `${prebuilt}/prebuilt-receipt.json`, `${prebuilt}/app-bootstrap.jsonc`, `${pair}/src/workers/hydra-issuer/wrangler.app-bootstrap.jsonc`];
  const inputs = await Promise.all(paths.map(p => readFile(p))), [manifestBytes, receiptBytes, configBytes, originalBytes] = inputs;
  const hash = bytes => createHash('sha256').update(bytes).digest('hex');
  const manifest = JSON.parse(manifestBytes), receipt = JSON.parse(receiptBytes), identity = JSON.parse(await readFile(env.MAPI_HYDRA_BOOTSTRAP_IDENTITIES));
  assertMatchingCandidate(manifest, manifest); assert.equal(receipt.candidateManifestSha256, hash(manifestBytes));
  if (env.MAPI_HYDRA_REMOTE_TEST !== '1' || !/^[0-9a-f]{64}$/.test(env.MAPI_HYDRA_EXPECTED_MANIFEST_SHA256 ?? '') ||
      env.MAPI_HYDRA_EXPECTED_MANIFEST_SHA256 !== hash(manifestBytes) || !env.MAPI_OPERATOR_TOKEN || !env.CLOUDFLARE_API_TOKEN ||
      !env.MAPI_HYDRA_SYNTHETIC_USER_FILE || !isAbsolute(env.MAPI_HYDRA_SYNTHETIC_USER_FILE)) throw Error('missing inputs');
  const target = new URL(manifest.inputs.qualificationOrigin);
  if (target.protocol !== 'https:' || target.origin !== manifest.inputs.qualificationOrigin || target.username || target.password ||
      target.pathname !== '/' || target.search || target.hash || ['localhost', '127.0.0.1', '[::1]'].includes(target.hostname)) throw Error('invalid target');
  const stage = bootstrapTarget(manifest, receipt, configBytes, originalBytes, pair, identity);
  const userPath = resolve(env.MAPI_HYDRA_SYNTHETIC_USER_FILE), parent = await realpath(dirname(userPath));
  if (parent !== dirname(userPath) || ((await stat(parent)).mode & 0o077) !== 0) throw Error('unprotected output directory');
  const intentPath = `${userPath}.intent`;
  // Refuse both paths before any hosted request. wx below remains the final
  // guard against an overwrite if another process races this check.
  for (const path of [userPath, intentPath]) {
    try { await stat(path); throw Error('output already exists'); } catch (err) { if (err.code !== 'ENOENT') throw err; }
  }
  const testHash = hash(await readFile('scripts/test-hydra-bootstrap-session.mjs'));
  const browserHash = hash(await readFile('scripts/hydra-bootstrap-session-browser.mjs'));
  const { chromium, request: playwrightRequest } = require('playwright');
  phase = 'deployment preflight';
  const before = await checkBootstrap({ manifest, stage, identity, token: env.CLOUDFLARE_API_TOKEN });
  api = await playwrightRequest.newContext({ timeout: 180000, maxRedirects: 0 });
  browser = await chromium.launch({ headless: true });
  const operator = { authorization: `Bearer ${env.MAPI_OPERATOR_TOKEN}` };
  phase = 'empty project check';
  const status = await api.get(`${target.origin}/_mapi/admin/status`, { headers: operator });
  assert.equal(status.status(), 200); const state = await status.json();
  assert.equal(state.ready, false); assert.equal(state.configurationReady, true); assert.equal(state.recoveryReady, true);
  assert.equal(state.maintenance, false); assert.equal(state.schemaVersion, 2);
  const email = `hydra-qualification-${randomUUID()}@example.test`, password = `A-${randomUUID()}!`;
  await writeFile(intentPath, JSON.stringify({ email, password, origin: target.origin, state: 'before-project-init' }) + '\n', { flag: 'wx', mode: 0o600 });
  phase = 'project initialization';
  const init = await api.post(`${target.origin}/_mapi/admin/init`, { headers: operator, data: { name: 'Synthetic Hydra qualification' } });
  assert.equal(init.status(), 200); const projectId = (await init.json()).projectId;
  assert.match(projectId, /^proj_[A-Za-z0-9_-]+$/);
  // Persist recovery inputs before creating the user; a lost response must not
  // be mistaken for a failed write and retried with a new identity.
  await writeFile(userPath, JSON.stringify({ projectId, email, password }) + '\n', { flag: 'wx', mode: 0o600 });
  phase = 'synthetic user creation';
  const user = await api.post(`${target.origin}/_mapi/admin/users`, { headers: operator, data: { email, password } });
  assert.equal(user.status(), 200);
  phase = 'official browser login and logout';
  const browserResult = await exerciseBootstrapBrowser({ browser, origin: target.origin, email, password });
  phase = 'deployment postflight';
  const after = await checkBootstrap({ manifest, stage, identity, token: env.CLOUDFLARE_API_TOKEN });
  assert.deepEqual(after, before);
  const postInputs = await Promise.all(paths.map(p => readFile(p))); if (postInputs.some((b, i) => hash(b) !== hash(inputs[i]))) throw Error('candidate inputs changed');
  assert.equal(hash(await readFile('scripts/test-hydra-bootstrap-session.mjs')), testHash);
  assert.equal(hash(await readFile('scripts/hydra-bootstrap-session-browser.mjs')), browserHash);
  console.log(JSON.stringify({ result: 'passed', environment: 'hosted-synthetic-bootstrap', candidateManifestSha256: hash(manifestBytes), runnerSha256: testHash,
    browserHelperSha256: browserHash,
    deploymentIdSha256: before.active.deploymentIdSha256, versionIdSha256: before.active.versionIdSha256, projectIdSha256: hash(projectId),
    projectCreated: true, syntheticUserCreated: true, ...browserResult,
    scope: 'bootstrap only; issuer disabled; no Hydra authorization, token, authority-failure or issuer-fence qualification' }));
} catch {
  console.error(`Hydra bootstrap session test failed during ${phase}; sensitive details suppressed. Inspect protected intent and hosted state before any retry.`);
  process.exitCode = 1;
} finally { if (browser) await browser.close(); if (api) await api.dispose(); }

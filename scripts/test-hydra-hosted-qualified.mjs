// Bracket the hosted synthetic RP with read-only candidate/deployment checks.
// Child diagnostics can contain credentials or provider data; never print them.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { readFile, stat } from 'node:fs/promises';
import { isAbsolute, resolve } from 'node:path';
import { expectedBindings } from './hydra-version-bindings.mjs';
import { bracketQualification } from './hydra-qualification-bracket.mjs';
import { qualificationInputFingerprint } from './hydra-qualification-inputs.mjs';
import { sha256 } from '../src/workers/hydra-issuer/candidate-manifest.mjs';

let stage = 'configuration';
try {
  const e = process.env, pair = e.MAPI_HYDRA_TEST_PAIR_DIR, candidate = e.MAPI_HYDRA_CANDIDATE_MANIFEST;
  if (e.MAPI_HYDRA_REMOTE_TEST !== '1' || e.MAPI_HYDRA_QUALIFICATION_PROVENANCE !== '1' ||
      !pair || !isAbsolute(pair) || !candidate || !isAbsolute(candidate) || !e.CLOUDFLARE_API_TOKEN || !e.MAPI_OPERATOR_TOKEN ||
      !e.MAPI_HYDRA_TEST_USER_FILE || !isAbsolute(e.MAPI_HYDRA_TEST_USER_FILE) ||
      !e.MAPI_HYDRA_CLIENT_INTENT_PATH || !isAbsolute(e.MAPI_HYDRA_CLIENT_INTENT_PATH) ||
      !/^[a-f0-9]{64}$/.test(e.MAPI_HYDRA_EXPECTED_MANIFEST_SHA256 ?? '')) throw Error('invalid inputs');
  if (((await stat(e.MAPI_HYDRA_TEST_USER_FILE)).mode & 0o777) !== 0o600) throw Error('unprotected user file');
  const manifest = JSON.parse(await readFile(candidate));
  const appPath = resolve(pair, 'src/workers/hydra-issuer/wrangler.app-isolated.jsonc');
  const issuerPath = resolve(pair, 'src/workers/hydra-issuer/wrangler.jsonc');
  const targets = expectedBindings(manifest, await readFile(appPath), await readFile(issuerPath), e.CLOUDFLARE_ACCOUNT_ID, {
    ISSUER: e.MAPI_HYDRA_ISSUER_NAMESPACE_ID, NEXTGEN_APPLICATION: e.MAPI_HYDRA_APP_NAMESPACE_ID, PROJECT_REGISTRY: e.MAPI_HYDRA_REGISTRY_NAMESPACE_ID,
  });
  if (e.MAPI_HYDRA_ORIGIN !== manifest.inputs.qualificationOrigin || await sha256(candidate) !== e.MAPI_HYDRA_EXPECTED_MANIFEST_SHA256) throw Error('candidate mismatch');
  const childEnv = { ...e, MAPI_HYDRA_APP_WORKER: targets.app.worker, MAPI_HYDRA_ISSUER_WORKER: targets.issuer.worker };
  const child = async (script, env, timeoutMs) => new Promise((ok, fail) => {
    const processChild = spawn(process.execPath, [script], { env, stdio: ['ignore', 'pipe', 'pipe'] });
    const chunks = []; let size = 0, overflow = false;
    processChild.stdout.on('data', chunk => { size += chunk.length; if (size <= 1024 * 1024) chunks.push(chunk); else { overflow = true; processChild.kill(); } });
    processChild.stderr.resume();
    const timer = setTimeout(() => { overflow = true; processChild.kill(); }, timeoutMs);
    processChild.on('error', () => { clearTimeout(timer); fail(Error('child failed')); });
    processChild.on('close', code => {
      clearTimeout(timer);
      if (code !== 0 || overflow) return fail(Error('child failed'));
      try { const lines = Buffer.concat(chunks).toString('utf8').trim().split('\n'); ok(JSON.parse(lines.at(-1))); }
      catch { fail(Error('child output invalid')); }
    });
  });
  const checkEnv = { ...childEnv }; delete checkEnv.MAPI_OPERATOR_TOKEN; delete checkEnv.MAPI_HYDRA_TEST_USER_FILE;
  const rpEnv = { ...childEnv }; delete rpEnv.CLOUDFLARE_API_TOKEN; delete rpEnv.CLOUDFLARE_API_KEY; delete rpEnv.CLOUDFLARE_EMAIL;
  const checkers = ['scripts/check-hydra-live-deployments.mjs', 'scripts/check-hydra-version-modules.mjs',
    'scripts/check-hydra-version-bindings.mjs', 'scripts/check-hydra-served-asset.mjs'];
  const snapshot = async () => {
    const result = [];
    for (const checker of checkers) {
      const value = await child(checker, checkEnv, 300000);
      assert.equal(value.candidateManifestSha256, e.MAPI_HYDRA_EXPECTED_MANIFEST_SHA256);
      assert.ok(['passed', 'observed'].includes(value.result)); result.push(value);
    }
    return result;
  };
  const fingerprint = () => qualificationInputFingerprint(pair, candidate);
  stage = 'qualification and provenance';
  const { snapshotSha256, fingerprint: verificationInputsSha256, result } = await bracketQualification({ snapshot, fingerprint,
    journey: () => child('scripts/test-hydra-hosted-rp.mjs', rpEnv, 1800000) });
  assert.equal(result.environment, 'hosted'); assert.equal(result.candidateManifestSha256, e.MAPI_HYDRA_EXPECTED_MANIFEST_SHA256);
  assert.equal(result.runnerSha256, await sha256('scripts/test-hydra-hosted-rp.mjs'));
  for (const field of ['loginConsent', 's256', 'scopedRevocation', 'managedLogout']) assert.equal(result[field], true);
  assert.equal(result.idToken, 'RS256 verified'); assert.equal(result.concurrentRefresh?.requests, 8);
  assert.ok([0, 1].includes(result.concurrentRefresh?.released));
  if (e.MAPI_HYDRA_LARGE_GRANT_TEST === '1') assert.deepEqual(result.largeGrantRevocation, { grants: 128, revoked: 1, neighboringRefreshes: 127 });
  else assert.equal(result.largeGrantRevocation, null);
  const digest = value => createHash('sha256').update(value).digest('hex');
  console.log(JSON.stringify({ result: 'passed', candidateManifestSha256: e.MAPI_HYDRA_EXPECTED_MANIFEST_SHA256,
    wrapperSha256: await sha256('scripts/test-hydra-hosted-qualified.mjs'), runnerSha256: result.runnerSha256, snapshotSha256, verificationInputsSha256,
    identitySha256: { appVersion: digest(e.MAPI_HYDRA_APP_VERSION), appDeployment: digest(e.MAPI_HYDRA_APP_DEPLOYMENT),
      issuerVersion: digest(e.MAPI_HYDRA_ISSUER_VERSION), issuerDeployment: digest(e.MAPI_HYDRA_ISSUER_DEPLOYMENT),
      issuerNamespace: digest(e.MAPI_HYDRA_ISSUER_NAMESPACE_ID), appNamespace: digest(e.MAPI_HYDRA_APP_NAMESPACE_ID),
      registryNamespace: digest(e.MAPI_HYDRA_REGISTRY_NAMESPACE_ID) },
    concurrentRefresh: { requests: 8, released: result.concurrentRefresh.released },
    largeGrantRevocation: e.MAPI_HYDRA_LARGE_GRANT_TEST === '1' ? { grants: 128, revoked: 1, neighboringRefreshes: 127 } : null,
    scope: 'matching provider snapshots before and after hosted synthetic RP; not continuous propagation, namespace history, secret values, durable receipts or fault/lifecycle evidence' }));
} catch { console.error(`Hosted qualification failed during ${stage}; sensitive details suppressed.`); process.exitCode = 1; }

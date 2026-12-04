import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

test('hosted qualification wrapper fails closed without explicit inputs and redacts secrets', () => {
  const secret = 'synthetic-token-do-not-print';
  for (const vars of [{}, { MAPI_HYDRA_REMOTE_TEST: '1' },
    { MAPI_HYDRA_REMOTE_TEST: '1', MAPI_HYDRA_QUALIFICATION_PROVENANCE: '1', MAPI_HYDRA_TEST_PAIR_DIR: 'relative' }]) {
    const run = spawnSync(process.execPath, ['scripts/test-hydra-hosted-qualified.mjs'], { encoding: 'utf8', timeout: 10000,
      env: { PATH: process.env.PATH, CLOUDFLARE_API_TOKEN: secret, MAPI_OPERATOR_TOKEN: secret, ...vars } });
    assert.notEqual(run.status, 0); assert.match(run.stderr, /failed during configuration/);
    assert.doesNotMatch(run.stdout + run.stderr, new RegExp(secret));
  }
});

test('qualification command brackets a simulated RP, redacts diagnostics and fails on drift', {
  skip: !process.env.MAPI_HYDRA_TEST_PAIR_DIR || !process.env.MAPI_HYDRA_CANDIDATE_MANIFEST,
}, async () => {
  const dir = await mkdtemp(resolve(tmpdir(), 'hydra-bracket-command-'));
  try {
    const pair = process.env.MAPI_HYDRA_TEST_PAIR_DIR, candidate = process.env.MAPI_HYDRA_CANDIDATE_MANIFEST;
    const candidateBytes = await readFile(candidate), manifest = JSON.parse(candidateBytes);
    const app = JSON.parse(await readFile(resolve(pair, 'src/workers/hydra-issuer/wrangler.app-isolated.jsonc')));
    const issuer = JSON.parse(await readFile(resolve(pair, 'src/workers/hydra-issuer/wrangler.jsonc')));
    const user = resolve(dir, 'user.json'); await writeFile(user, '{}', { mode: 0o600 });
    const secret = 'synthetic-token-do-not-print';
    const checkers = ['check-hydra-live-deployments.mjs', 'check-hydra-version-modules.mjs', 'check-hydra-version-bindings.mjs', 'check-hydra-served-asset.mjs'];
    for (const scenario of ['success', 'changed', 'preflight-fail', 'rp-fail']) {
      const trace = resolve(dir, scenario);
      const run = spawnSync(process.execPath, ['scripts/test-hydra-hosted-qualified.mjs'], { encoding: 'utf8', timeout: 30000, env: {
        PATH: process.env.PATH, NODE_OPTIONS: `--import=${resolve('scripts/hydra-qualified-command-fixture.mjs')}`,
        TEST_TRACE_PATH: trace, TEST_BRACKET_CASE: scenario, TEST_EXPECTED_APP: app.env.staging.name, TEST_EXPECTED_ISSUER: issuer.env.staging.name,
        MAPI_HYDRA_REMOTE_TEST: '1', MAPI_HYDRA_QUALIFICATION_PROVENANCE: '1', MAPI_HYDRA_TEST_PAIR_DIR: pair,
        MAPI_HYDRA_CANDIDATE_MANIFEST: candidate, MAPI_HYDRA_EXPECTED_MANIFEST_SHA256: createHash('sha256').update(candidateBytes).digest('hex'),
        MAPI_HYDRA_CLIENT_INTENT_PATH: resolve(dir, `intent-${scenario}.json`),
        MAPI_HYDRA_TEST_USER_FILE: user, MAPI_OPERATOR_TOKEN: secret, CLOUDFLARE_API_TOKEN: secret, CLOUDFLARE_ACCOUNT_ID: app.account_id,
        MAPI_HYDRA_ORIGIN: manifest.inputs.qualificationOrigin, MAPI_HYDRA_ISSUER_NAMESPACE_ID: '1'.repeat(32),
        MAPI_HYDRA_APP_NAMESPACE_ID: '2'.repeat(32), MAPI_HYDRA_REGISTRY_NAMESPACE_ID: '3'.repeat(32),
        MAPI_HYDRA_APP_VERSION: '11111111-1111-4111-8111-111111111111', MAPI_HYDRA_APP_DEPLOYMENT: '22222222-2222-4222-8222-222222222222',
        MAPI_HYDRA_ISSUER_VERSION: '33333333-3333-4333-8333-333333333333', MAPI_HYDRA_ISSUER_DEPLOYMENT: '44444444-4444-4444-8444-444444444444',
        MAPI_HYDRA_LARGE_GRANT_TEST: '1',
      } });
      const calls = (await readFile(trace, 'utf8')).trim().split('\n').map(x => x.split('/').at(-1));
      assert.deepEqual(calls, scenario === 'preflight-fail' ? [checkers[0]] : [...checkers, 'test-hydra-hosted-rp.mjs', ...checkers]);
      assert.doesNotMatch(run.stdout + run.stderr, /synthetic-token-do-not-print|synthetic-sensitive-diagnostic|do-not-copy|11111111-1111/);
      if (scenario === 'success') {
        assert.equal(run.status, 0); const result = JSON.parse(run.stdout);
        assert.equal(result.result, 'passed'); assert.equal(result.largeGrantRevocation.neighboringRefreshes, 127);
        assert.deepEqual(result.concurrentRefresh, { requests: 8, released: 1 });
        assert.match(result.identitySha256.appVersion, /^[a-f0-9]{64}$/);
        assert.match(result.verificationInputsSha256, /^[a-f0-9]{64}$/);
        const selection = { format: 'mapi-hydra-qualification-selection-v1' };
        for (const key of ['candidateManifestSha256', 'verificationInputsSha256', 'wrapperSha256', 'runnerSha256', 'snapshotSha256', 'identitySha256']) selection[key] = result[key];
        selection.verifierSha256 = createHash('sha256').update(await readFile('scripts/verify-hydra-qualification-evidence.mjs')).digest('hex');
        const selectionPath = resolve(dir, 'selection.json'), receiptPath = resolve(dir, 'receipt.json');
        await writeFile(selectionPath, JSON.stringify(selection)); await writeFile(receiptPath, run.stdout);
        const match = spawnSync(process.execPath, ['scripts/verify-hydra-qualification-evidence.mjs', pair, candidate, selectionPath, receiptPath], { encoding: 'utf8', timeout: 30000, env: { PATH: process.env.PATH } });
        assert.equal(match.status, 0, match.stderr); assert.equal(JSON.parse(match.stdout).result, 'matched');
      } else {
        assert.notEqual(run.status, 0); assert.match(run.stderr, /failed during qualification and provenance/);
      }
    }
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('wrapper rejects an unexpected manifest before provider access', {
  skip: !process.env.MAPI_HYDRA_TEST_PAIR_DIR || !process.env.MAPI_HYDRA_CANDIDATE_MANIFEST,
}, async () => {
  const dir = await mkdtemp(resolve(tmpdir(), 'hydra-bracket-guard-'));
  try {
    const pair = process.env.MAPI_HYDRA_TEST_PAIR_DIR, candidate = process.env.MAPI_HYDRA_CANDIDATE_MANIFEST;
    const manifest = JSON.parse(await readFile(candidate));
    const config = JSON.parse(await readFile(resolve(pair, 'src/workers/hydra-issuer/wrangler.app-isolated.jsonc')));
    const user = resolve(dir, 'user.json'), marker = resolve(dir, 'network'), preload = resolve(dir, 'preload.mjs');
    await writeFile(user, '{}', { mode: 0o600 });
    await writeFile(preload, `import { writeFileSync } from 'node:fs'; globalThis.fetch = async () => { writeFileSync(process.env.TEST_NETWORK_MARKER, 'called'); throw Error('unexpected network'); };`);
    const secret = 'synthetic-token-do-not-print';
    const run = spawnSync(process.execPath, ['scripts/test-hydra-hosted-qualified.mjs'], { encoding: 'utf8', timeout: 10000, env: {
      PATH: process.env.PATH, NODE_OPTIONS: `--import=${preload}`, TEST_NETWORK_MARKER: marker,
      MAPI_HYDRA_REMOTE_TEST: '1', MAPI_HYDRA_QUALIFICATION_PROVENANCE: '1', MAPI_HYDRA_TEST_PAIR_DIR: pair,
      MAPI_HYDRA_CANDIDATE_MANIFEST: candidate, MAPI_HYDRA_EXPECTED_MANIFEST_SHA256: '0'.repeat(64),
      MAPI_HYDRA_TEST_USER_FILE: user, MAPI_OPERATOR_TOKEN: secret, CLOUDFLARE_API_TOKEN: secret, CLOUDFLARE_ACCOUNT_ID: config.account_id,
      MAPI_HYDRA_ORIGIN: manifest.inputs.qualificationOrigin, MAPI_HYDRA_ISSUER_NAMESPACE_ID: '1'.repeat(32),
      MAPI_HYDRA_APP_NAMESPACE_ID: '2'.repeat(32), MAPI_HYDRA_REGISTRY_NAMESPACE_ID: '3'.repeat(32),
    } });
    assert.notEqual(run.status, 0); assert.match(run.stderr, /failed during configuration/);
    assert.doesNotMatch(run.stdout + run.stderr, new RegExp(secret));
    await assert.rejects(stat(marker), { code: 'ENOENT' });
  } finally { await rm(dir, { recursive: true, force: true }); }
});

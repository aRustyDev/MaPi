import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import test from 'node:test';

test('RP runner rejects unsafe target modes before reading inputs or making requests', () => {
  const secret = 'synthetic-operator-do-not-log';
  const common = { PATH: process.env.PATH, ...(process.env.NODE_PATH ? { NODE_PATH: process.env.NODE_PATH } : {}),
    MAPI_OPERATOR_TOKEN: secret, MAPI_HYDRA_TEST_USER_FILE: '/nonexistent/synthetic-user', MAPI_HYDRA_CANDIDATE_MANIFEST: '/nonexistent/candidate' };
  for (const variables of [
    { MAPI_HYDRA_ORIGIN: 'http://example.test', MAPI_HYDRA_REMOTE_TEST: '1' },
    { MAPI_HYDRA_ORIGIN: 'https://example.test' },
    { MAPI_HYDRA_ORIGIN: 'https://127.0.0.1:12345' },
    { MAPI_HYDRA_ORIGIN: 'https://localhost:12345', MAPI_HYDRA_ALLOW_LOOPBACK: '1' },
  ]) {
    const run = spawnSync(process.execPath, ['scripts/test-hydra-hosted-rp.mjs'], { env: { ...common, ...variables }, encoding: 'utf8', timeout: 15000 });
    assert.notEqual(run.status, 0); assert.match(run.stderr, /qualification failed during configuration/);
    assert.doesNotMatch(run.stdout + run.stderr, new RegExp(secret));
  }
});

test('large-grant mode requires an explicit value before contacting an issuer', () => {
  const secret = 'synthetic-operator-do-not-log';
  const run = spawnSync(process.execPath, ['scripts/test-hydra-hosted-rp.mjs'], { encoding: 'utf8', timeout: 15000, env: {
    PATH: process.env.PATH, ...(process.env.NODE_PATH ? { NODE_PATH: process.env.NODE_PATH } : {}),
    MAPI_HYDRA_ORIGIN: 'https://example.test', MAPI_HYDRA_REMOTE_TEST: '1', MAPI_HYDRA_LARGE_GRANT_TEST: '0',
    MAPI_OPERATOR_TOKEN: secret, MAPI_HYDRA_TEST_USER_FILE: '/nonexistent/user', MAPI_HYDRA_CANDIDATE_MANIFEST: '/nonexistent/candidate',
  } });
  assert.notEqual(run.status, 0); assert.match(run.stderr, /qualification failed during configuration/);
  assert.doesNotMatch(run.stdout + run.stderr, new RegExp(secret));
});

test('RP runner rejects a mismatched candidate before contacting an issuer', async () => {
  const directory = await mkdtemp(resolve(tmpdir(), 'mapi-rp-guard-'));
  const secret = 'synthetic-operator-do-not-log';
  try {
    const user = resolve(directory, 'user.json'), candidate = resolve(directory, 'candidate.json');
    await writeFile(user, JSON.stringify({ projectId: 'proj_synthetic', email: 'user@example.test', password: 'synthetic-password' }), { mode: 0o600 });
    const manifest = JSON.parse(await readFile('docs/src/reports/hydra-browser-candidate.json', 'utf8'));
    for (const field of ['packageLockSha256', 'pairSizeScriptSha256', 'qualificationPreparationSha256']) {
      const changed = structuredClone(manifest); changed.inputs[field] = '0'.repeat(64);
      await writeFile(candidate, JSON.stringify(changed));
      const run = spawnSync(process.execPath, ['scripts/test-hydra-hosted-rp.mjs'], { encoding: 'utf8', timeout: 15000, env: {
        PATH: process.env.PATH, ...(process.env.NODE_PATH ? { NODE_PATH: process.env.NODE_PATH } : {}), MAPI_HYDRA_ORIGIN: 'https://127.0.0.1:1',
        MAPI_HYDRA_ALLOW_LOOPBACK: '1', MAPI_OPERATOR_TOKEN: secret, MAPI_HYDRA_TEST_USER_FILE: user, MAPI_HYDRA_CANDIDATE_MANIFEST: candidate,
      } });
      assert.notEqual(run.status, 0); assert.match(run.stderr, /qualification failed during configuration/);
      assert.doesNotMatch(run.stdout + run.stderr, /synthetic-operator-do-not-log|synthetic-password/);
    }
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test('RP runner rejects a hosted origin outside the prepared candidate', async () => {
  const directory = await mkdtemp(resolve(tmpdir(), 'mapi-rp-origin-'));
  try {
    const user = resolve(directory, 'user.json'), candidate = resolve(directory, 'candidate.json');
    await writeFile(user, JSON.stringify({ projectId: 'proj_synthetic', email: 'user@example.test', password: 'synthetic-password' }));
    const manifest = JSON.parse(await readFile('docs/src/reports/hydra-retained-candidate.json', 'utf8'));
    manifest.inputs.qualificationPreparationSha256 = 'a'.repeat(64);
    manifest.inputs.qualificationOrigin = 'https://approved.example.test';
    await writeFile(candidate, JSON.stringify(manifest));
    const run = spawnSync(process.execPath, ['scripts/test-hydra-hosted-rp.mjs'], { encoding: 'utf8', timeout: 15000, env: {
      PATH: process.env.PATH, ...(process.env.NODE_PATH ? { NODE_PATH: process.env.NODE_PATH } : {}), MAPI_HYDRA_ORIGIN: 'https://other.example.test',
      MAPI_HYDRA_REMOTE_TEST: '1', MAPI_OPERATOR_TOKEN: 'synthetic-operator-do-not-log', MAPI_HYDRA_TEST_USER_FILE: user, MAPI_HYDRA_CANDIDATE_MANIFEST: candidate,
    } });
    assert.notEqual(run.status, 0); assert.match(run.stderr, /qualification failed during configuration/);
    assert.doesNotMatch(run.stdout + run.stderr, /synthetic-operator-do-not-log|synthetic-password/);
  } finally { await rm(directory, { recursive: true, force: true }); }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

test('live-session runner rejects a mismatched candidate before contacting the provider', {
  skip: !process.env.MAPI_HYDRA_PREBUILT_PAIR || !process.env.MAPI_HYDRA_PREBUILT_DIR || !process.env.MAPI_HYDRA_CANDIDATE_MANIFEST,
}, async () => {
  const dir = await mkdtemp(resolve(tmpdir(), 'hydra-live-authority-guard-'));
  try {
    const prebuilt = process.env.MAPI_HYDRA_PREBUILT_DIR, config = JSON.parse(await readFile(resolve(prebuilt, 'app-bootstrap.jsonc')));
    const identity = resolve(dir, 'identity.json'), user = resolve(dir, 'user.json');
    await writeFile(identity, JSON.stringify({ account: config.account_id, worker: config.env.staging.name }));
    await writeFile(user, JSON.stringify({ projectId: 'proj_synthetic', email: 'user@example.test', password: 'fake-password' }), { mode: 0o600 });
    const env = { ...process.env, MAPI_HYDRA_TEST_PAIR_DIR: process.env.MAPI_HYDRA_PREBUILT_PAIR, MAPI_HYDRA_PREBUILT_DIR: prebuilt,
      MAPI_HYDRA_CANDIDATE_MANIFEST: process.env.MAPI_HYDRA_CANDIDATE_MANIFEST, MAPI_HYDRA_BOOTSTRAP_IDENTITIES: identity,
      MAPI_HYDRA_SYNTHETIC_USER_FILE: user, MAPI_HYDRA_EXPECTED_MANIFEST_SHA256: 'a'.repeat(64), MAPI_HYDRA_REMOTE_TEST: '1',
      CLOUDFLARE_API_TOKEN: 'secret-marker-do-not-print' };
    const r = spawnSync(process.execPath, ['scripts/test-hydra-live-session-authority.mjs'], { env, encoding: 'utf8', timeout: 10000 });
    assert.notEqual(r.status, 0); assert.match(r.stderr, /during configuration/);
    assert.doesNotMatch(r.stdout + r.stderr, /secret-marker-do-not-print|fake-password/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

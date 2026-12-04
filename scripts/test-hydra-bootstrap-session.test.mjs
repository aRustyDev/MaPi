import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

test('hosted bootstrap refuses mismatched candidate and existing synthetic-user file before network access', {
  skip: !process.env.MAPI_HYDRA_PREBUILT_PAIR || !process.env.MAPI_HYDRA_PREBUILT_DIR || !process.env.MAPI_HYDRA_CANDIDATE_MANIFEST,
}, async () => {
  const dir = await mkdtemp(resolve(tmpdir(), 'hydra-bootstrap-guard-'));
  try {
    const pair = process.env.MAPI_HYDRA_PREBUILT_PAIR, prebuilt = process.env.MAPI_HYDRA_PREBUILT_DIR, manifest = process.env.MAPI_HYDRA_CANDIDATE_MANIFEST;
    const config = JSON.parse(await readFile(resolve(prebuilt, 'app-bootstrap.jsonc'))), identity = resolve(dir, 'identity.json'), user = resolve(dir, 'user.json');
    await writeFile(identity, JSON.stringify({ account: config.account_id, worker: config.env.staging.name }));
    const env = { ...process.env, MAPI_HYDRA_TEST_PAIR_DIR: pair, MAPI_HYDRA_PREBUILT_DIR: prebuilt, MAPI_HYDRA_CANDIDATE_MANIFEST: manifest,
      MAPI_HYDRA_BOOTSTRAP_IDENTITIES: identity, MAPI_HYDRA_REMOTE_TEST: '1', MAPI_HYDRA_SYNTHETIC_USER_FILE: user,
      CLOUDFLARE_API_TOKEN: 'secret-marker-do-not-print', MAPI_OPERATOR_TOKEN: 'operator-marker-do-not-print', MAPI_HYDRA_EXPECTED_MANIFEST_SHA256: 'a'.repeat(64) };
    const run = () => spawnSync(process.execPath, ['scripts/test-hydra-bootstrap-session.mjs'], { env, encoding: 'utf8', timeout: 10000 });
    let r = run(); assert.notEqual(r.status, 0); assert.match(r.stderr, /during configuration/); assert.doesNotMatch(r.stdout + r.stderr, /marker-do-not-print/);
    env.MAPI_HYDRA_EXPECTED_MANIFEST_SHA256 = createHash('sha256').update(await readFile(manifest)).digest('hex');
    await writeFile(user, 'unchanged'); r = run(); assert.notEqual(r.status, 0); assert.match(r.stderr, /during configuration/);
    assert.equal(await readFile(user, 'utf8'), 'unchanged'); assert.doesNotMatch(r.stdout + r.stderr, /marker-do-not-print/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

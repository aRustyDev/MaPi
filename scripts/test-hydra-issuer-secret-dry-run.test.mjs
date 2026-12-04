import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import test from 'node:test';

test('secret dry run rejects a mismatched candidate and suppresses credentials', {
  skip: !process.env.MAPI_HYDRA_TEST_PAIR_DIR || !process.env.MAPI_HYDRA_PREBUILT_DIR || !process.env.MAPI_HYDRA_CANDIDATE_MANIFEST,
}, async () => {
  const directory = await mkdtemp(resolve(tmpdir(), 'hydra-secret-guard-'));
  try {
    const candidate = JSON.parse(await readFile(process.env.MAPI_HYDRA_CANDIDATE_MANIFEST));
    candidate.artifacts['Issuer config'] = '0'.repeat(64);
    const path = resolve(directory, 'candidate.json'); await writeFile(path, JSON.stringify(candidate));
    const secret = 'synthetic-environment-secret-do-not-print';
    const run = spawnSync(process.execPath, ['scripts/test-hydra-issuer-secret-dry-run.mjs'], { encoding: 'utf8', timeout: 30000,
      env: { PATH: process.env.PATH, MAPI_HYDRA_TEST_PAIR_DIR: process.env.MAPI_HYDRA_TEST_PAIR_DIR,
        MAPI_HYDRA_PREBUILT_DIR: process.env.MAPI_HYDRA_PREBUILT_DIR, MAPI_HYDRA_CANDIDATE_MANIFEST: path,
        HYDRA_SYSTEM_SECRET: secret, CLOUDFLARE_API_TOKEN: secret } });
    assert.notEqual(run.status, 0); assert.match(run.stderr, /dry run failed; details suppressed/);
    assert.doesNotMatch(run.stdout + run.stderr, new RegExp(secret));
  } finally { await rm(directory, { recursive: true, force: true }); }
});

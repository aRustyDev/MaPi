import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import test from 'node:test';

test('retained browser rehearsal rejects changed baseline before starting workerd', { skip: !process.env.MAPI_HYDRA_TEST_RETAIN_DIR || !process.env.MAPI_HYDRA_CANDIDATE_MANIFEST }, async () => {
  const dir = await mkdtemp(resolve(tmpdir(), 'hydra-retained-browser-test-'));
  try {
    const manifest = JSON.parse(await readFile(process.env.MAPI_HYDRA_CANDIDATE_MANIFEST));
    manifest.artifacts['Nextgen baseline'] = '0'.repeat(64);
    const candidate = resolve(dir, 'candidate.json'); await writeFile(candidate, JSON.stringify(manifest));
    const baselinePath = resolve(process.env.MAPI_HYDRA_TEST_RETAIN_DIR, 'worker/generated/baseline.json');
    const before = await readFile(baselinePath);
    const result = spawnSync(process.execPath, ['scripts/test-hydra-browser.mjs'], { encoding: 'utf8', timeout: 30000, env: {
      PATH: process.env.PATH, ...(process.env.NODE_PATH ? { NODE_PATH: process.env.NODE_PATH } : {}),
      MAPI_HYDRA_TEST_PAIR_DIR: process.env.MAPI_HYDRA_TEST_RETAIN_DIR, MAPI_HYDRA_CANDIDATE_MANIFEST: candidate,
    } });
    assert.notEqual(result.status, 0); assert.match(result.stderr, /retained Nextgen baseline mismatch/);
    assert.deepEqual(await readFile(baselinePath), before);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

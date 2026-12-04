import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

test('retention refuses existing or unsafe output before changing caller files', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'hydra-retain-safety-'));
  try {
    const sentinel = join(dir, 'keep'); await writeFile(sentinel, 'do not modify');
    const common = { PATH: process.env.PATH, MAPI_HYDRA_CANDIDATE_MANIFEST: join(dir, 'candidate.json') };
    for (const env of [
      { ...common, MAPI_HYDRA_RETAIN_PAIR_DIR: dir },
      { ...common, MAPI_HYDRA_RETAIN_PAIR_DIR: 'relative-output' },
      { PATH: process.env.PATH, MAPI_HYDRA_RETAIN_PAIR_DIR: join(dir, 'new') },
    ]) {
      const result = spawnSync(process.execPath, ['scripts/hydra-pair-size.mjs'], { env, encoding: 'utf8', timeout: 10000 });
      assert.notEqual(result.status, 0);
      assert.equal(await readFile(sentinel, 'utf8'), 'do not modify');
    }
  } finally { await rm(dir, { recursive: true, force: true }); }
});

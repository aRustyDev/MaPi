import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import test from 'node:test';
import { loadPrebuiltFixture } from './hydra-prebuilt-fixture.mjs';

test('prebuilt fixture rejects changed module and configuration digests', { skip: !process.env.MAPI_HYDRA_PREBUILT_PAIR || !process.env.MAPI_HYDRA_CANDIDATE_MANIFEST }, async () => {
  const dir = await mkdtemp(resolve(tmpdir(), 'hydra-prebuilt-fixture-'));
  try {
    const original = JSON.parse(await readFile(process.env.MAPI_HYDRA_CANDIDATE_MANIFEST));
    for (const [name, mutate, expected] of [
      ['config', value => { value.artifacts['App config'] = '0'.repeat(64); }, /App config mismatch/],
      ['module', value => { value.packages.issuer.modules['worker.js'] = '0'.repeat(64); }, /issuer module mismatch/],
    ]) {
      const manifest = structuredClone(original); mutate(manifest);
      const path = resolve(dir, `${name}.json`), output = resolve(dir, `${name}-output`);
      await writeFile(path, JSON.stringify(manifest));
      await mkdir(output);
      await assert.rejects(() => loadPrebuiltFixture(process.env.MAPI_HYDRA_PREBUILT_PAIR, path, output), expected);
    }
  } finally { await rm(dir, { recursive: true, force: true }); }
});

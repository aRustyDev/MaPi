import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

test('clean-pair check rejects missing configuration without exposing credentials', () => {
  const env = { ...process.env, MAPI_HYDRA_CANDIDATE_MANIFEST: '', CLOUDFLARE_API_TOKEN: 'secret-marker-do-not-print' };
  const result = spawnSync(process.execPath, ['scripts/check-hydra-pair-from-clean.mjs'], { env, encoding: 'utf8' });
  assert.notEqual(result.status, 0); assert.doesNotMatch(result.stdout + result.stderr, /secret-marker-do-not-print/);
});

test('clean-pair check rejects a changed Nextgen pin before building', { skip: !process.env.MAPI_HYDRA_CANDIDATE_MANIFEST }, async () => {
  const dir = await mkdtemp(resolve(tmpdir(), 'hydra-clean-pair-guard-'));
  try {
    const m = JSON.parse(await readFile(process.env.MAPI_HYDRA_CANDIDATE_MANIFEST)); m.inputs.nextgenSourcePin = 'a'.repeat(40);
    const path = resolve(dir, 'manifest.json'); await writeFile(path, JSON.stringify(m));
    const env = { ...process.env, MAPI_HYDRA_CANDIDATE_MANIFEST: path, MAPI_HYDRA_PREBUILT_PAIR: dir,
      MAPI_NEXTGEN_SOURCE: dir, MAPI_HYDRA_ISSUER_WASM: '/invalid/issuer.wasm', MAPI_HYDRA_GO_BIN: '/invalid/go', MAPI_HYDRA_BASELINE_EPOCH: '1796401702' };
    const result = spawnSync(process.execPath, ['scripts/check-hydra-pair-from-clean.mjs'], { env, encoding: 'utf8' });
    assert.notEqual(result.status, 0); assert.doesNotMatch(result.stdout, /Starting .*build/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

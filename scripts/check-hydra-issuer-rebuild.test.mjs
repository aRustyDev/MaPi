import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

test('rebuild check rejects missing inputs without exposing credentials', () => {
  const env = { ...process.env, MAPI_HYDRA_CANDIDATE_MANIFEST: '', CLOUDFLARE_API_TOKEN: 'secret-marker-do-not-print' };
  const result = spawnSync(process.execPath, ['scripts/check-hydra-issuer-rebuild.mjs'], { env, encoding: 'utf8' });
  assert.notEqual(result.status, 0); assert.doesNotMatch(result.stdout + result.stderr, /secret-marker-do-not-print/);
});

test('rebuild check rejects a changed pinned source before building', {
  skip: !process.env.MAPI_HYDRA_CANDIDATE_MANIFEST,
}, async () => {
  const dir = await mkdtemp(resolve(tmpdir(), 'hydra-rebuild-guard-'));
  try {
    const m = JSON.parse(await readFile(process.env.MAPI_HYDRA_CANDIDATE_MANIFEST));
    m.inputs.hydraSourcePin = 'a'.repeat(40);
    const path = resolve(dir, 'manifest.json'); await writeFile(path, JSON.stringify(m));
    const env = { ...process.env, MAPI_HYDRA_CANDIDATE_MANIFEST: path,
      MAPI_HYDRA_PREBUILT_PAIR: dir, HYDRA_SOURCE: dir, MAPI_HYDRA_GO_BIN: '/invalid/go', MAPI_HYDRA_GARBLE: '/invalid/garble', MAPI_HYDRA_WASM_OPT: '/invalid/wasm-opt' };
    const result = spawnSync(process.execPath, ['scripts/check-hydra-issuer-rebuild.mjs'], { env, encoding: 'utf8' });
    assert.notEqual(result.status, 0); assert.doesNotMatch(result.stdout, /Starting .*build/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

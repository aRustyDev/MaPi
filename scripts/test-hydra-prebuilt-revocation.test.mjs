import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import test from 'node:test';

test('prebuilt revocation fixture rejects a changed module and barrier instrumentation', { skip: !process.env.MAPI_HYDRA_PREBUILT_PAIR || !process.env.MAPI_HYDRA_CANDIDATE_MANIFEST }, async () => {
  const dir = await mkdtemp(resolve(tmpdir(), 'hydra-prebuilt-revocation-'));
  try {
    const manifest = JSON.parse(await readFile(process.env.MAPI_HYDRA_CANDIDATE_MANIFEST));
    manifest.packages.issuer.modules['worker.js'] = '0'.repeat(64);
    const altered = resolve(dir, 'candidate.json'); await writeFile(altered, JSON.stringify(manifest));
    const common = { PATH: process.env.PATH, ...(process.env.NODE_PATH ? { NODE_PATH: process.env.NODE_PATH } : {}),
      MAPI_HYDRA_PREBUILT_PAIR: process.env.MAPI_HYDRA_PREBUILT_PAIR, MAPI_HYDRA_CANDIDATE_MANIFEST: altered };
    const mismatch = spawnSync(process.execPath, ['scripts/test-hydra-revocation.mjs'], { env: common, encoding: 'utf8', timeout: 30000 });
    assert.notEqual(mismatch.status, 0); assert.match(mismatch.stderr, /issuer module mismatch/);
    const barrier = spawnSync(process.execPath, ['scripts/test-hydra-revocation.mjs'], { env: { ...common, MAPI_HYDRA_REVOKE_BARRIER: '1' }, encoding: 'utf8', timeout: 30000 });
    assert.notEqual(barrier.status, 0); assert.match(barrier.stderr, /cannot use the barrier subclass/);
    const conflicting = spawnSync(process.execPath, ['scripts/test-hydra-revocation.mjs'], { env: { ...common, MAPI_HYDRA_POSTCOMMIT_PROXY: '1', MAPI_HYDRA_RESTART_TEST: '1' }, encoding: 'utf8', timeout: 30000 });
    assert.notEqual(conflicting.status, 0); assert.match(conflicting.stderr, /authority proxy requires prebuilt mode without other test modes/);
    const logoutWithoutProxy = spawnSync(process.execPath, ['scripts/test-hydra-revocation.mjs'], { env: { ...common, MAPI_HYDRA_LOGOUT_PROXY_ONLY: '1' }, encoding: 'utf8', timeout: 30000 });
    assert.notEqual(logoutWithoutProxy.status, 0); assert.match(logoutWithoutProxy.stderr, /logout-only mode requires the authority proxy/);
    const invalidCase = spawnSync(process.execPath, ['scripts/test-hydra-revocation.mjs'], { env: { ...common, MAPI_HYDRA_POSTCOMMIT_PROXY: '1', MAPI_HYDRA_LOGOUT_PROXY_ONLY: '1', MAPI_HYDRA_PROXY_LOGOUT_CASE: 'invalid' }, encoding: 'utf8', timeout: 30000 });
    assert.notEqual(invalidCase.status, 0); assert.match(invalidCase.stderr, /valid case/);
    const missingPredecessor = spawnSync(process.execPath, ['scripts/test-hydra-revocation.mjs'], { env: { ...common, MAPI_HYDRA_RESTART_TEST: '1', MAPI_HYDRA_PREDECESSOR_PAIR: '/tmp/missing' }, encoding: 'utf8', timeout: 30000 });
    assert.notEqual(missingPredecessor.status, 0); assert.match(missingPredecessor.stderr, /predecessor requires absolute pair and manifest/);
    const missingSchema = spawnSync(process.execPath, ['scripts/test-hydra-revocation.mjs'], { env: { ...common, MAPI_HYDRA_MIGRATION_FAULT: '1' }, encoding: 'utf8', timeout: 30000 });
    assert.notEqual(missingSchema.status, 0); assert.match(missingSchema.stderr, /migration fault requires schema emulation/);
    const invalidSchema = spawnSync(process.execPath, ['scripts/test-hydra-revocation.mjs'], { env: { ...common, MAPI_HYDRA_RESTART_TEST: '1', MAPI_HYDRA_EMULATE_SCHEMA: '3' }, encoding: 'utf8', timeout: 30000 });
    assert.notEqual(invalidSchema.status, 0); assert.match(invalidSchema.stderr, /schema emulation requires version 1 or 2/);
    const invalidFuture = spawnSync(process.execPath, ['scripts/test-hydra-revocation.mjs'], { env: { ...common, MAPI_HYDRA_FUTURE_SCHEMA: '1' }, encoding: 'utf8', timeout: 30000 });
    assert.notEqual(invalidFuture.status, 0); assert.match(invalidFuture.stderr, /future schema test requires prebuilt restart mode/);
    const conflictingFuture = spawnSync(process.execPath, ['scripts/test-hydra-revocation.mjs'], { env: { ...common, MAPI_HYDRA_RESTART_TEST: '1', MAPI_HYDRA_FUTURE_SCHEMA: '1', MAPI_HYDRA_EMULATE_SCHEMA: '1' }, encoding: 'utf8', timeout: 30000 });
    assert.notEqual(conflictingFuture.status, 0); assert.match(conflictingFuture.stderr, /future schema test requires prebuilt restart mode/);
    const conflictingGate = spawnSync(process.execPath, ['scripts/test-hydra-revocation.mjs'], { env: { ...common, MAPI_HYDRA_RESTART_TEST: '1', MAPI_HYDRA_REAL_GATE_OUTAGE: '1' }, encoding: 'utf8', timeout: 30000 });
    assert.notEqual(conflictingGate.status, 0); assert.match(conflictingGate.stderr, /real gate outage requires prebuilt mode without other test modes/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('replacement fixture rejects altered predecessor bytes and configuration', { skip: !process.env.MAPI_HYDRA_PREBUILT_PAIR || !process.env.MAPI_HYDRA_CANDIDATE_MANIFEST || !process.env.MAPI_HYDRA_PREDECESSOR_PAIR || !process.env.MAPI_HYDRA_PREDECESSOR_MANIFEST }, async () => {
  const dir = await mkdtemp(resolve(tmpdir(), 'hydra-predecessor-revocation-'));
  try {
    const original = JSON.parse(await readFile(process.env.MAPI_HYDRA_PREDECESSOR_MANIFEST));
    const env = { PATH: process.env.PATH, ...(process.env.NODE_PATH ? { NODE_PATH: process.env.NODE_PATH } : {}),
      MAPI_HYDRA_PREBUILT_PAIR: process.env.MAPI_HYDRA_PREBUILT_PAIR, MAPI_HYDRA_CANDIDATE_MANIFEST: process.env.MAPI_HYDRA_CANDIDATE_MANIFEST,
      MAPI_HYDRA_PREDECESSOR_PAIR: process.env.MAPI_HYDRA_PREDECESSOR_PAIR, MAPI_HYDRA_RESTART_TEST: '1' };
    for (const [name, mutate, expected] of [
      ['module', m => { m.packages.issuer.modules['worker.js'] = '0'.repeat(64); }, /predecessor issuer module mismatch/],
      ['config', m => { m.artifacts['App config'] = '0'.repeat(64); }, /predecessor App config mismatch/],
    ]) {
      const changed = structuredClone(original); mutate(changed);
      const path = resolve(dir, `${name}.json`); await writeFile(path, JSON.stringify(changed));
      const result = spawnSync(process.execPath, ['scripts/test-hydra-revocation.mjs'], { env: { ...env, MAPI_HYDRA_PREDECESSOR_MANIFEST: path }, encoding: 'utf8', timeout: 30000 });
      assert.notEqual(result.status, 0); assert.match(result.stderr, expected);
    }
  } finally { await rm(dir, { recursive: true, force: true }); }
});

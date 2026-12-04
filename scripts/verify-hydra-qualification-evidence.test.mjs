import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import test from 'node:test';
import { sha256 } from '../src/workers/hydra-issuer/candidate-manifest.mjs';
import { qualificationInputFingerprint } from './hydra-qualification-inputs.mjs';
import { verifyQualificationReceipt, verifyRetainedPair } from './verify-hydra-qualification-evidence.mjs';

const make = () => {
  const identitySha256 = Object.fromEntries(['appVersion', 'appDeployment', 'issuerVersion', 'issuerDeployment', 'issuerNamespace', 'appNamespace', 'registryNamespace'].map((x, i) => [x, String(i + 1).repeat(64)]));
  const selection = { format: 'mapi-hydra-qualification-selection-v1', candidateManifestSha256: 'a'.repeat(64), wrapperSha256: 'b'.repeat(64),
    runnerSha256: 'c'.repeat(64), snapshotSha256: 'd'.repeat(64), verificationInputsSha256: 'e'.repeat(64), verifierSha256: 'f'.repeat(64), identitySha256 };
  const receipt = { ...structuredClone(selection), result: 'passed', scope: 'matching provider snapshots before and after hosted synthetic RP; not continuous propagation, namespace history, secret values, durable receipts or fault/lifecycle evidence',
    concurrentRefresh: { requests: 8, released: 1 }, largeGrantRevocation: { grants: 128, revoked: 1, neighboringRefreshes: 127 } };
  const local = { candidateManifestSha256: selection.candidateManifestSha256, wrapperSha256: selection.wrapperSha256,
    runnerSha256: selection.runnerSha256, verificationInputsSha256: selection.verificationInputsSha256, verifierSha256: selection.verifierSha256 };
  return { selection, receipt, local };
};

test('receipt requires the independently selected candidate, checker, snapshot and all deployment identities', () => {
  const { selection, receipt, local } = make(); assert.doesNotThrow(() => verifyQualificationReceipt(selection, receipt, local));
  for (const mutate of [
    r => { r.candidateManifestSha256 = 'f'.repeat(64); }, r => { r.verificationInputsSha256 = 'f'.repeat(64); },
    r => { r.snapshotSha256 = 'f'.repeat(64); }, r => { r.wrapperSha256 = 'f'.repeat(64); },
    r => { r.runnerSha256 = 'f'.repeat(64); }, r => { r.identitySha256.appDeployment = 'f'.repeat(64); },
    r => { r.identitySha256.issuerVersion = 'f'.repeat(64); }, r => { r.identitySha256.issuerNamespace = 'f'.repeat(64); },
    r => { r.concurrentRefresh.released = 2; }, r => { r.largeGrantRevocation.neighboringRefreshes = 126; },
    r => { r.result = 'failed'; }, r => { delete r.identitySha256.appNamespace; },
  ]) { const changed = structuredClone(receipt); mutate(changed); assert.throws(() => verifyQualificationReceipt(selection, changed, local)); }
  assert.throws(() => verifyQualificationReceipt(selection, receipt, { ...local, verificationInputsSha256: 'f'.repeat(64) }));
});

test('retained pair verification rejects changed or extra package bytes', async () => {
  const root = await mkdtemp(resolve(tmpdir(), 'hydra-evidence-pair-'));
  try {
    const files = [
      ['Nextgen Wasm', 'worker/generated/nextgen.wasm'], ['Nextgen baseline', 'worker/generated/baseline.json'],
      ['Login asset', 'worker/assets/zitadel-login.mjs'], ['Issuer Wasm', '.mapi/hydra-issuer/issuer.wasm'],
      ['App source', 'worker/app.js'], ['Issuer source', 'src/workers/hydra-issuer/worker.js'],
      ['App config', 'src/workers/hydra-issuer/wrangler.app-isolated.jsonc'], ['Issuer config', 'src/workers/hydra-issuer/wrangler.jsonc'],
      ['Bootstrap config', 'src/workers/hydra-issuer/wrangler.app-bootstrap.jsonc'],
    ];
    const manifest = { artifacts: {}, packages: {} };
    for (const [label, file] of files) {
      const path = resolve(root, file); await mkdir(resolve(path, '..'), { recursive: true }); await writeFile(path, label);
      manifest.artifacts[label] = await sha256(path);
    }
    for (const label of ['issuer', 'app', 'app-bootstrap']) {
      const dir = resolve(root, `bundle-${label}`); await mkdir(dir); await writeFile(resolve(dir, 'module.js'), label);
      manifest.packages[label] = { modules: { 'module.js': await sha256(resolve(dir, 'module.js')) } };
    }
    await verifyRetainedPair(root, manifest);
    await writeFile(resolve(root, 'bundle-issuer/module.js'), 'changed');
    await assert.rejects(verifyRetainedPair(root, manifest));
    await writeFile(resolve(root, 'bundle-issuer/module.js'), 'issuer');
    await writeFile(resolve(root, 'bundle-app/unexpected.js'), 'extra');
    await assert.rejects(verifyRetainedPair(root, manifest));
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('CLI checks the retained candidate with a synthetic matching receipt and rejects a changed deployment', {
  skip: !process.env.MAPI_HYDRA_TEST_PAIR_DIR || !process.env.MAPI_HYDRA_CANDIDATE_MANIFEST,
}, async () => {
  const pair = process.env.MAPI_HYDRA_TEST_PAIR_DIR, candidate = process.env.MAPI_HYDRA_CANDIDATE_MANIFEST;
  const directory = await mkdtemp(resolve(tmpdir(), 'hydra-evidence-verifier-'));
  try {
    const { selection, receipt } = make();
    selection.candidateManifestSha256 = await sha256(candidate);
    selection.verificationInputsSha256 = await qualificationInputFingerprint(pair, candidate);
    selection.wrapperSha256 = await sha256('scripts/test-hydra-hosted-qualified.mjs');
    selection.runnerSha256 = await sha256('scripts/test-hydra-hosted-rp.mjs');
    selection.verifierSha256 = await sha256('scripts/verify-hydra-qualification-evidence.mjs');
    for (const key of ['candidateManifestSha256', 'verificationInputsSha256', 'wrapperSha256', 'runnerSha256']) receipt[key] = selection[key];
    const selectionPath = resolve(directory, 'selection.json'), receiptPath = resolve(directory, 'receipt.json');
    await writeFile(selectionPath, JSON.stringify(selection)); await writeFile(receiptPath, JSON.stringify(receipt));
    const run = () => spawnSync(process.execPath, ['scripts/verify-hydra-qualification-evidence.mjs', pair, candidate, selectionPath, receiptPath], { encoding: 'utf8', timeout: 30000 });
    const good = run(); assert.equal(good.status, 0, good.stderr); assert.equal(JSON.parse(good.stdout).result, 'matched');
    receipt.identitySha256.appDeployment = 'f'.repeat(64); await writeFile(receiptPath, JSON.stringify(receipt));
    const bad = run(); assert.notEqual(bad.status, 0); assert.match(bad.stderr, /did not match/);
    assert.equal((await readFile(candidate)).length > 0, true);
  } finally { await rm(directory, { recursive: true, force: true }); }
});

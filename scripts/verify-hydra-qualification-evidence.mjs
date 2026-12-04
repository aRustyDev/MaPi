// Compare a trusted, independently selected identity with a qualification
// receipt and the retained candidate bytes. This does not authenticate inputs.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { isAbsolute, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { assertMatchingCandidate, sha256 } from '../src/workers/hydra-issuer/candidate-manifest.mjs';
import { qualificationInputFingerprint } from './hydra-qualification-inputs.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const digest = value => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
const identityKeys = ['appVersion', 'appDeployment', 'issuerVersion', 'issuerDeployment', 'issuerNamespace', 'appNamespace', 'registryNamespace'].sort();

export function verifyQualificationReceipt(selection, receipt, local) {
  assert.equal(selection?.format, 'mapi-hydra-qualification-selection-v1');
  for (const key of ['candidateManifestSha256', 'wrapperSha256', 'runnerSha256', 'snapshotSha256', 'verificationInputsSha256']) {
    assert.ok(digest(selection[key]) && receipt?.[key] === selection[key], `receipt ${key} mismatch`);
  }
  assert.equal(selection.candidateManifestSha256, local.candidateManifestSha256);
  assert.equal(selection.wrapperSha256, local.wrapperSha256);
  assert.equal(selection.runnerSha256, local.runnerSha256);
  assert.equal(selection.verificationInputsSha256, local.verificationInputsSha256);
  assert.ok(digest(selection.verifierSha256)); assert.equal(selection.verifierSha256, local.verifierSha256);
  assert.ok(selection.identitySha256 && typeof selection.identitySha256 === 'object' && !Array.isArray(selection.identitySha256));
  assert.deepEqual(Object.keys(selection.identitySha256).sort(), identityKeys);
  assert.ok(identityKeys.every(key => digest(selection.identitySha256[key])));
  assert.deepEqual(receipt.identitySha256, selection.identitySha256);
  assert.equal(receipt.result, 'passed');
  assert.equal(receipt.scope, 'matching provider snapshots before and after hosted synthetic RP; not continuous propagation, namespace history, secret values, durable receipts or fault/lifecycle evidence');
  assert.deepEqual(Object.keys(receipt.concurrentRefresh ?? {}).sort(), ['released', 'requests']);
  assert.equal(receipt.concurrentRefresh.requests, 8); assert.ok([0, 1].includes(receipt.concurrentRefresh.released));
  assert.deepEqual(receipt.largeGrantRevocation, { grants: 128, revoked: 1, neighboringRefreshes: 127 });
}

export async function verifyRetainedPair(pair, manifest) {
  const files = [
    ['Nextgen Wasm', 'worker/generated/nextgen.wasm'], ['Nextgen baseline', 'worker/generated/baseline.json'],
    ['Login asset', 'worker/assets/zitadel-login.mjs'], ['Issuer Wasm', '.mapi/hydra-issuer/issuer.wasm'],
    ['App source', 'worker/app.js'], ['Issuer source', 'src/workers/hydra-issuer/worker.js'],
    ['App config', 'src/workers/hydra-issuer/wrangler.app-isolated.jsonc'],
    ['Issuer config', 'src/workers/hydra-issuer/wrangler.jsonc'], ['Bootstrap config', 'src/workers/hydra-issuer/wrangler.app-bootstrap.jsonc'],
  ];
  for (const [label, path] of files) assert.equal(await sha256(resolve(pair, path)), manifest.artifacts[label], `${label} mismatch`);
  for (const label of ['issuer', 'app', 'app-bootstrap']) {
    const dir = resolve(pair, `bundle-${label}`), modules = manifest.packages[label].modules;
    const names = (await readdir(dir, { withFileTypes: true })).filter(x => x.isFile() && x.name !== 'README.md' && !x.name.endsWith('.map')).map(x => x.name).sort();
    assert.deepEqual(names, Object.keys(modules).sort());
    for (const name of names) assert.equal(await sha256(resolve(dir, name)), modules[name], `${label} module mismatch`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [pair, candidate, selectionPath, receiptPath, ...extra] = process.argv.slice(2);
    assert.ok(!extra.length && [pair, candidate, selectionPath, receiptPath].every(x => x && isAbsolute(x)));
    const [bytes, selectedBytes, receiptBytes] = await Promise.all([readFile(candidate), readFile(selectionPath), readFile(receiptPath)]);
    const manifest = JSON.parse(bytes), selection = JSON.parse(selectedBytes), receipt = JSON.parse(receiptBytes);
    assertMatchingCandidate(manifest, manifest);
    const local = { candidateManifestSha256: hash(bytes), verificationInputsSha256: await qualificationInputFingerprint(pair, candidate),
      wrapperSha256: await sha256('scripts/test-hydra-hosted-qualified.mjs'), runnerSha256: await sha256('scripts/test-hydra-hosted-rp.mjs'),
      verifierSha256: await sha256('scripts/verify-hydra-qualification-evidence.mjs') };
    verifyQualificationReceipt(selection, receipt, local);
    await verifyRetainedPair(pair, manifest);
    assert.equal(await sha256(candidate), local.candidateManifestSha256);
    assert.equal(await qualificationInputFingerprint(pair, candidate), local.verificationInputsSha256);
    assert.equal(await sha256('scripts/verify-hydra-qualification-evidence.mjs'), local.verifierSha256);
    console.log(JSON.stringify({ result: 'matched', candidateManifestSha256: local.candidateManifestSha256,
      receiptSha256: hash(receiptBytes), selectionSha256: hash(selectedBytes), verificationInputsSha256: local.verificationInputsSha256, verifierSha256: local.verifierSha256,
      scope: 'identity and retained bytes comparison only; selection, receipt, provider observations and test execution require independent authentication' }));
  } catch { console.error('Hydra qualification evidence did not match; details suppressed.'); process.exitCode = 1; }
}

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { mkdtemp, readFile, readdir, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import test from 'node:test';
import { sha256 } from '../src/workers/hydra-issuer/candidate-manifest.mjs';
import { qualificationInputFingerprint } from './hydra-qualification-inputs.mjs';
import { signaturePayload } from './verify-signed-hydra-evidence.mjs';
import { bundlePaths } from './prepare-hydra-evidence-bundle.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const spki = key => key.export({ type: 'spki', format: 'der' }).toString('base64');
const pair = process.env.MAPI_HYDRA_TEST_PAIR_DIR, candidate = process.env.MAPI_HYDRA_CANDIDATE_MANIFEST;

test('curates and re-verifies signed retained evidence and rejects unsafe inputs', { skip: !pair || !candidate }, async () => {
  const dir = await mkdtemp(resolve(await realpath(tmpdir()), 'hydra-evidence-bundle-'));
  try {
    const selectionKey = generateKeyPairSync('ed25519'), receiptKey = generateKeyPairSync('ed25519');
    const identitySha256 = Object.fromEntries(['appVersion', 'appDeployment', 'issuerVersion', 'issuerDeployment', 'issuerNamespace', 'appNamespace', 'registryNamespace'].map((x, i) => [x, String(i + 1).repeat(64)]));
    const selection = { format: 'mapi-hydra-qualification-selection-v1', candidateManifestSha256: await sha256(candidate),
      wrapperSha256: await sha256('scripts/test-hydra-hosted-qualified.mjs'), runnerSha256: await sha256('scripts/test-hydra-hosted-rp.mjs'),
      verifierSha256: await sha256('scripts/verify-hydra-qualification-evidence.mjs'), verificationInputsSha256: await qualificationInputFingerprint(pair, candidate),
      snapshotSha256: 'a'.repeat(64), identitySha256 };
    const receipt = { result: 'passed', candidateManifestSha256: selection.candidateManifestSha256, wrapperSha256: selection.wrapperSha256,
      runnerSha256: selection.runnerSha256, snapshotSha256: selection.snapshotSha256, verificationInputsSha256: selection.verificationInputsSha256,
      identitySha256, concurrentRefresh: { requests: 8, released: 1 }, largeGrantRevocation: { grants: 128, revoked: 1, neighboringRefreshes: 127 },
      scope: 'matching provider snapshots before and after hosted synthetic RP; not continuous propagation, namespace history, secret values, durable receipts or fault/lifecycle evidence' };
    const policy = { format: 'mapi-hydra-evidence-trust-v1', gateSha256: await sha256('scripts/verify-signed-hydra-evidence.mjs'),
      selectionKeySpkiBase64: spki(selectionKey.publicKey), receiptKeySpkiBase64: spki(receiptKey.publicKey) };
    const bytes = { selection: Buffer.from(JSON.stringify(selection)), receipt: Buffer.from(JSON.stringify(receipt)), policy: Buffer.from(JSON.stringify(policy)) };
    const paths = Object.fromEntries(['selection', 'selectionSig', 'receipt', 'receiptSig', 'policy', 'bundle'].map(name => [name, resolve(dir, name)]));
    await Promise.all([writeFile(paths.selection, bytes.selection), writeFile(paths.receipt, bytes.receipt), writeFile(paths.policy, bytes.policy),
      writeFile(paths.selectionSig, sign(null, signaturePayload('selection', bytes.selection), selectionKey.privateKey)),
      writeFile(paths.receiptSig, sign(null, signaturePayload('receipt', bytes.receipt), receiptKey.privateKey))]);
    const args = [pair, candidate, paths.selection, paths.selectionSig, paths.receipt, paths.receiptSig, paths.policy, paths.bundle];
    const run = () => spawnSync(process.execPath, ['scripts/prepare-hydra-evidence-bundle.mjs', ...args],
      { encoding: 'utf8', timeout: 120000, env: { PATH: process.env.PATH, MAPI_HYDRA_TRUST_POLICY_SHA256: hash(bytes.policy) } });
    const good = run(); assert.equal(good.status, 0, good.stderr);
    assert.deepEqual((await readdir(paths.bundle)).sort(), ['candidate.json', 'pair', 'policy.json', 'receipt.json', 'receipt.sig', 'selection.json', 'selection.sig']);
    assert.deepEqual(await readdir(resolve(paths.bundle, 'pair/.mapi/hydra-issuer')), ['issuer.wasm']);
    assert.equal(await sha256(resolve(paths.bundle, 'pair/.mapi/hydra-issuer/issuer.wasm')), await sha256(resolve(pair, '.mapi/hydra-issuer/issuer.wasm')));
    assert.notEqual(run().status, 0); assert.deepEqual(await readFile(resolve(paths.bundle, 'receipt.json')), bytes.receipt);
    await rm(paths.bundle, { recursive: true });
    await writeFile(paths.receipt, Buffer.concat([bytes.receipt, Buffer.from(' ')]));
    assert.notEqual(run().status, 0); await assert.rejects(readdir(paths.bundle), { code: 'ENOENT' });
    const extra = Buffer.from(JSON.stringify({ ...receipt, privateField: 'secret' }));
    await writeFile(paths.receipt, extra);
    await writeFile(paths.receiptSig, sign(null, signaturePayload('receipt', extra), receiptKey.privateKey));
    assert.notEqual(run().status, 0); await assert.rejects(readdir(paths.bundle), { code: 'ENOENT' });
    await writeFile(paths.receipt, bytes.receipt);
    await writeFile(paths.receiptSig, sign(null, signaturePayload('receipt', bytes.receipt), receiptKey.privateKey));
    const link = resolve(dir, 'receipt-link'); await symlink(paths.receipt, link);
    args[4] = link; assert.notEqual(run().status, 0); args[4] = paths.receipt;
    const manifest = JSON.parse(await readFile(candidate));
    assert.throws(() => bundlePaths(manifest, { ...selection, privateField: 'secret' }, receipt, policy));
    assert.throws(() => bundlePaths(manifest, selection, { ...receipt, privateField: 'secret' }, policy));
    const unsafe = structuredClone(manifest); unsafe.packages.issuer.modules['../secret'] = unsafe.packages.issuer.modules['worker.js'];
    delete unsafe.packages.issuer.modules['worker.js'];
    assert.throws(() => bundlePaths(unsafe, selection, receipt, policy));
  } finally { await rm(dir, { recursive: true, force: true }); }
});

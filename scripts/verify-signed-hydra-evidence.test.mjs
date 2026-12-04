import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import test from 'node:test';
import { sha256 } from '../src/workers/hydra-issuer/candidate-manifest.mjs';
import { qualificationInputFingerprint } from './hydra-qualification-inputs.mjs';
import { signaturePayload, verifyEvidenceSignatures } from './verify-signed-hydra-evidence.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const spki = key => key.export({ type: 'spki', format: 'der' }).toString('base64');

test('signing payload command creates exact scoped input and refuses to overwrite', async () => {
  const dir = await mkdtemp(resolve(tmpdir(), 'hydra-sign-payload-'));
  try {
    const input = resolve(dir, 'selection.json'), output = resolve(dir, 'payload');
    await writeFile(input, '{"candidate":"synthetic"}');
    const run = () => spawnSync(process.execPath, ['scripts/hydra-evidence-signing-payload.mjs', 'selection', input, output], { encoding: 'utf8', timeout: 10000 });
    assert.equal(run().status, 0);
    assert.deepEqual(await readFile(output), signaturePayload('selection', await readFile(input)));
    assert.notEqual(run().status, 0);
    assert.deepEqual(await readFile(output), signaturePayload('selection', await readFile(input)));
  } finally { await rm(dir, { recursive: true, force: true }); }
});

test('signatures require a pinned policy, distinct trusted keys and correct domains', () => {
  const selectionKey = generateKeyPairSync('ed25519'), receiptKey = generateKeyPairSync('ed25519');
  const selection = Buffer.from('{"selection":true}'), receipt = Buffer.from('{"receipt":true}'), gate = 'a'.repeat(64);
  const policy = { format: 'mapi-hydra-evidence-trust-v1', gateSha256: gate, selectionKeySpkiBase64: spki(selectionKey.publicKey), receiptKeySpkiBase64: spki(receiptKey.publicKey) };
  const policyBytes = Buffer.from(JSON.stringify(policy)), selectionSignature = sign(null, signaturePayload('selection', selection), selectionKey.privateKey),
    receiptSignature = sign(null, signaturePayload('receipt', receipt), receiptKey.privateKey);
  const check = (p = policyBytes, expected = hash(p), s = selection, ss = selectionSignature, r = receipt, rs = receiptSignature, g = gate) =>
    verifyEvidenceSignatures(p, expected, s, ss, r, rs, g);
  assert.doesNotThrow(() => check());
  assert.throws(() => check(policyBytes, '0'.repeat(64)));
  assert.throws(() => check(policyBytes, hash(policyBytes), Buffer.from('{}')));
  assert.throws(() => check(policyBytes, hash(policyBytes), selection, receiptSignature, receipt, selectionSignature));
  assert.throws(() => check(policyBytes, hash(policyBytes), selection, selectionSignature, receipt, receiptSignature, '0'.repeat(64)));
  assert.throws(() => check(policyBytes, hash(policyBytes), selection, Buffer.alloc(63)));
  const sameKeys = Buffer.from(JSON.stringify({ ...policy, receiptKeySpkiBase64: policy.selectionKeySpkiBase64 }));
  assert.throws(() => check(sameKeys));
  const malformed = Buffer.from(JSON.stringify({ ...policy, selectionKeySpkiBase64: policy.selectionKeySpkiBase64 + 'AA' }));
  assert.throws(() => check(malformed));
  const wrongRole = sign(null, signaturePayload('receipt', selection), selectionKey.privateKey);
  assert.throws(() => check(policyBytes, hash(policyBytes), selection, wrongRole));
});

test('signed CLI checks actual retained bytes with synthetic signers and rejects a changed receipt', {
  skip: !process.env.MAPI_HYDRA_TEST_PAIR_DIR || !process.env.MAPI_HYDRA_CANDIDATE_MANIFEST,
}, async () => {
  const dir = await mkdtemp(resolve(tmpdir(), 'hydra-signed-evidence-'));
  try {
    const pair = process.env.MAPI_HYDRA_TEST_PAIR_DIR, candidate = process.env.MAPI_HYDRA_CANDIDATE_MANIFEST;
    const selectionKey = generateKeyPairSync('ed25519'), receiptKey = generateKeyPairSync('ed25519');
    const identitySha256 = Object.fromEntries(['appVersion', 'appDeployment', 'issuerVersion', 'issuerDeployment', 'issuerNamespace', 'appNamespace', 'registryNamespace'].map((x, i) => [x, String(i + 1).repeat(64)]));
    const selection = { format: 'mapi-hydra-qualification-selection-v1', candidateManifestSha256: await sha256(candidate),
      wrapperSha256: await sha256('scripts/test-hydra-hosted-qualified.mjs'), runnerSha256: await sha256('scripts/test-hydra-hosted-rp.mjs'),
      verifierSha256: await sha256('scripts/verify-hydra-qualification-evidence.mjs'), verificationInputsSha256: await qualificationInputFingerprint(pair, candidate),
      snapshotSha256: 'a'.repeat(64), identitySha256 };
    const receipt = { ...structuredClone(selection), result: 'passed', concurrentRefresh: { requests: 8, released: 1 },
      largeGrantRevocation: { grants: 128, revoked: 1, neighboringRefreshes: 127 },
      scope: 'matching provider snapshots before and after hosted synthetic RP; not continuous propagation, namespace history, secret values, durable receipts or fault/lifecycle evidence' };
    const policy = { format: 'mapi-hydra-evidence-trust-v1', gateSha256: await sha256('scripts/verify-signed-hydra-evidence.mjs'),
      selectionKeySpkiBase64: spki(selectionKey.publicKey), receiptKeySpkiBase64: spki(receiptKey.publicKey) };
    const bytes = { selection: Buffer.from(JSON.stringify(selection)), receipt: Buffer.from(JSON.stringify(receipt)), policy: Buffer.from(JSON.stringify(policy)) };
    const paths = Object.fromEntries(['selection', 'selectionSig', 'receipt', 'receiptSig', 'policy'].map(name => [name, resolve(dir, name)]));
    await Promise.all([writeFile(paths.selection, bytes.selection), writeFile(paths.receipt, bytes.receipt), writeFile(paths.policy, bytes.policy),
      writeFile(paths.selectionSig, sign(null, signaturePayload('selection', bytes.selection), selectionKey.privateKey)),
      writeFile(paths.receiptSig, sign(null, signaturePayload('receipt', bytes.receipt), receiptKey.privateKey))]);
    const run = () => spawnSync(process.execPath, ['scripts/verify-signed-hydra-evidence.mjs', pair, candidate, paths.selection, paths.selectionSig, paths.receipt, paths.receiptSig, paths.policy],
      { encoding: 'utf8', timeout: 30000, env: { PATH: process.env.PATH, MAPI_HYDRA_TRUST_POLICY_SHA256: hash(bytes.policy) } });
    const good = run(); assert.equal(good.status, 0, good.stderr); assert.equal(JSON.parse(good.stdout).result, 'matched');
    await writeFile(paths.receipt, Buffer.concat([bytes.receipt, Buffer.from(' ')]));
    const bad = run(); assert.notEqual(bad.status, 0); assert.match(bad.stderr, /did not match/);
  } finally { await rm(dir, { recursive: true, force: true }); }
});

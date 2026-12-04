// Verify detached signatures from independently trusted selection and receipt
// signers, then compare their exact bytes with the retained candidate.
import assert from 'node:assert/strict';
import { createHash, createPublicKey, verify } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { isAbsolute } from 'node:path';
import { pathToFileURL } from 'node:url';
import { assertMatchingCandidate, sha256 } from '../src/workers/hydra-issuer/candidate-manifest.mjs';
import { qualificationInputFingerprint } from './hydra-qualification-inputs.mjs';
import { verifyQualificationReceipt, verifyRetainedPair } from './verify-hydra-qualification-evidence.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const digestPattern = /^[a-f0-9]{64}$/;
export function signaturePayload(role, bytes) {
  if (!['selection', 'receipt'].includes(role) || !Buffer.isBuffer(bytes)) throw Error('invalid signature input');
  return Buffer.concat([Buffer.from(`mapi-hydra-${role}-v1\0`, 'utf8'), createHash('sha256').update(bytes).digest()]);
}

export function verifyEvidenceSignatures(policyBytes, expectedPolicyHash, selectionBytes, selectionSignature, receiptBytes, receiptSignature, gateHash) {
  assert.ok(Buffer.isBuffer(policyBytes) && policyBytes.length <= 16384 && digestPattern.test(expectedPolicyHash ?? ''));
  assert.equal(hash(policyBytes), expectedPolicyHash, 'untrusted policy');
  const policy = JSON.parse(policyBytes);
  assert.equal(policy.format, 'mapi-hydra-evidence-trust-v1');
  assert.ok(digestPattern.test(policy.gateSha256 ?? '')); assert.equal(policy.gateSha256, gateHash);
  const publicKey = encoded => {
    assert.ok(typeof encoded === 'string' && encoded.length <= 1024 && /^[A-Za-z0-9+/]+={0,2}$/.test(encoded));
    const der = Buffer.from(encoded, 'base64'); assert.equal(der.toString('base64'), encoded);
    const key = createPublicKey({ key: der, format: 'der', type: 'spki' }); assert.equal(key.asymmetricKeyType, 'ed25519');
    assert.deepEqual(key.export({ format: 'der', type: 'spki' }), der);
    return { key, der };
  };
  const selectionKey = publicKey(policy.selectionKeySpkiBase64), receiptKey = publicKey(policy.receiptKeySpkiBase64);
  assert.notDeepEqual(selectionKey.der, receiptKey.der, 'signer keys must differ');
  assert.ok(Buffer.isBuffer(selectionSignature) && selectionSignature.length === 64 && Buffer.isBuffer(receiptSignature) && receiptSignature.length === 64);
  assert.ok(verify(null, signaturePayload('selection', selectionBytes), selectionKey.key, selectionSignature));
  assert.ok(verify(null, signaturePayload('receipt', receiptBytes), receiptKey.key, receiptSignature));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [pair, candidate, selectionPath, selectionSignaturePath, receiptPath, receiptSignaturePath, policyPath, ...extra] = process.argv.slice(2);
    assert.ok(!extra.length && [pair, candidate, selectionPath, selectionSignaturePath, receiptPath, receiptSignaturePath, policyPath].every(x => x && isAbsolute(x)));
    const [candidateBytes, selectionBytes, selectionSignature, receiptBytes, receiptSignature, policyBytes] = await Promise.all(
      [candidate, selectionPath, selectionSignaturePath, receiptPath, receiptSignaturePath, policyPath].map(path => readFile(path)));
    const gateSha256 = await sha256('scripts/verify-signed-hydra-evidence.mjs');
    verifyEvidenceSignatures(policyBytes, process.env.MAPI_HYDRA_TRUST_POLICY_SHA256, selectionBytes, selectionSignature, receiptBytes, receiptSignature, gateSha256);
    const manifest = JSON.parse(candidateBytes), selection = JSON.parse(selectionBytes), receipt = JSON.parse(receiptBytes);
    assertMatchingCandidate(manifest, manifest);
    const local = { candidateManifestSha256: hash(candidateBytes), verificationInputsSha256: await qualificationInputFingerprint(pair, candidate),
      wrapperSha256: await sha256('scripts/test-hydra-hosted-qualified.mjs'), runnerSha256: await sha256('scripts/test-hydra-hosted-rp.mjs'),
      verifierSha256: await sha256('scripts/verify-hydra-qualification-evidence.mjs') };
    verifyQualificationReceipt(selection, receipt, local); await verifyRetainedPair(pair, manifest);
    assert.equal(await sha256(candidate), local.candidateManifestSha256);
    assert.equal(await qualificationInputFingerprint(pair, candidate), local.verificationInputsSha256);
    assert.equal(await sha256('scripts/verify-hydra-qualification-evidence.mjs'), local.verifierSha256);
    assert.equal(await sha256('scripts/verify-signed-hydra-evidence.mjs'), gateSha256);
    console.log(JSON.stringify({ result: 'matched', candidateManifestSha256: local.candidateManifestSha256, selectionSha256: hash(selectionBytes),
      receiptSha256: hash(receiptBytes), trustPolicySha256: hash(policyBytes), gateSha256,
      scope: 'signatures and retained-byte comparison only; signer authority, provider observations and actual test execution require independent assurance' }));
  } catch { console.error('Signed Hydra qualification evidence did not match; details suppressed.'); process.exitCode = 1; }
}

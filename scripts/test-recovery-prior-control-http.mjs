import assert from 'node:assert/strict';
import { handleRecoveryControl, recoveryControlHTTPAuthority } from '../worker/recovery-control-http.js';

const digest = 'a'.repeat(64);
const challenge = {
  version: 1, nonce: 'nonce', projectId: 'project', recoveryId: 'current', epoch: 'current_epoch', objectId: 'owner', generation: 3,
  backupDigest: digest, bookmarkDigest: digest, restoreDigest: digest, priorRecoveryId: 'old', priorEpoch: 'old_epoch', priorGeneration: 2,
  priorScopeDigest: digest, stateDigest: digest, lineageDigest: digest, lineageLength: 2,
};
let received = 0, fetched = 0;
const env = { MAPI_PRIOR_SNAPSHOT_ACCESS_AUD: 'audience', RECOVERY_PRIOR_SNAPSHOT_AUTHORITY: { getByName(name) {
  assert.equal(name, challenge.projectId);
  return { async verifyPriorSnapshot(value) { received++; return { ...value, snapshotStateVerified: true }; } };
} } };
const send = (value, audience = 'audience') => handleRecoveryControl(new Request('https://authority.invalid/v1/recovery/control/prior-recovery-snapshot', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(value),
}), env, { access: { aud: audience } });
const authority = recoveryControlHTTPAuthority({ origin: 'https://authority.invalid', clientId: 'id', clientSecret: 'secret', operation: 'prior-recovery-snapshot',
  fetcher: async (url, options) => { fetched++; return handleRecoveryControl(new Request(url, options), env, { access: { aud: 'audience' } }); },
});
assert.equal((await send(challenge, 'wrong')).status, 403);
assert.equal((await authority.verifyPriorSnapshot(challenge)).lineageDigest, digest);
assert.equal((await authority.verifyPriorSnapshot({ ...challenge, generation: 2, lineageLength: 1 })).lineageLength, 1);
assert.equal((await authority.verifyPriorSnapshot({ ...challenge, generation: 17, lineageLength: 16 })).lineageLength, 16);
assert.equal(received, 3);
const bad = [
  { lineageLength: 1 }, { lineageLength: 0 }, { lineageLength: null }, { lineageLength: 17, generation: 18 },
  { generation: 1 }, { priorGeneration: 1 }, { lineageDigest: 'not-a-digest' }, { stateDigest: null },
  { priorRecoveryId: 'current' }, { priorEpoch: 'current_epoch' }, { objectId: null },
];
for (const change of bad) {
  const invalid = { ...challenge, ...change };
  assert.equal((await send(invalid)).status, 400);
  await assert.rejects(() => authority.verifyPriorSnapshot(invalid), /Invalid control authority challenge/);
}
assert.equal(received, 3, 'invalid or unauthorized requests reached authority');
assert.equal(fetched, 3, 'invalid client challenges reached transport');
const mismatch = recoveryControlHTTPAuthority({ origin: 'https://authority.invalid', clientId: 'id', clientSecret: 'secret', operation: 'prior-recovery-snapshot',
  fetcher: async () => Response.json({ ...challenge, lineageDigest: 'b'.repeat(64) }),
});
await assert.rejects(() => mismatch.verifyPriorSnapshot(challenge), /Control authority unavailable or invalid/);
console.log('Prior-snapshot authority bridge enforces bounded lineage, scope and response binding.');

import assert from 'node:assert/strict';
import { assertFreshWriterAuthorization, writeStagingHydraClient } from '../worker/hydra-client-writer.js';

const originalNow = Date.now;
let now = 1000;
Date.now = () => now;
try {
  await assertFreshWriterAuthorization(2000, async () => true);
  await assert.rejects(() => assertFreshWriterAuthorization(2000, async () => false), /authorization expired/);
  now = 2000;
  await assert.rejects(() => assertFreshWriterAuthorization(2000, async () => true), /authorization expired/);
  now = 1000;
  await assert.rejects(() => assertFreshWriterAuthorization(2000, async () => { now = 2000; return true; }), /authorization expired/);
  now = 1000;
  let claimed = false, invoked = false;
  const row = { applied: 0, claimed: 0, client_id: 'client', prior_version: 'old', version: 'new', state: 'revoked', metadata_digest: '', sequence: 1 };
  const inventory = {
    async recordClient() {}, async pendingClient() { return row; },
    async claimClient() { claimed = true; now = 2000; return true; },
    async confirmClient() { throw Error('unexpected confirmation'); },
  };
  const policy = {
    async authorizeStore(request) { return { ...request, expiresAt: 2000, exclusiveOwnership: true, authorized: true }; },
    async beginWriter() {},
    async authorizeRevocation(request) { return { ...request, expiresAt: 2000, exclusiveOwnership: true, writerLockHeld: true, clientGrantsFenced: true, downstreamSessionsRevoked: true, inFlightDrained: true, heldUntilRelease: true }; },
  };
  const env = { MAPI_LOCAL_TEST: '1', MAPI_HYDRA_WRITER_STAGING_ENABLED: '1', MAPI_HYDRA_CLIENT_LIFECYCLE_STAGING_ENABLED: '1', HYDRA_ISSUER: 'issuer', MAPI_INVENTORY_CONTROL_TOKEN: 'token', MAPI_SECRET_POLICY_CONTROL_TOKEN: 'token', HYDRA_SESSION_AUTHORITY: { async clientWriterJob() { return true; } }, RECOVERY_CREDENTIAL_INVENTORY: { getByName: () => inventory }, RECOVERY_SECRET_POLICY_OBJECT: { getByName: () => policy }, RECOVERY_CLIENT_REVOCATION_AUTHORITY: { async verifyRevocation() {} } };
  await assert.rejects(() => writeStagingHydraClient(env, 'project', 'event', 'client', 'old', 'new', 'revoke', '', async () => { invoked = true; }), /authorization expired/);
  assert.equal(claimed, true);
  assert.equal(invoked, false);
} finally {
  Date.now = originalNow;
}
console.log('Client writer authorization fails closed if the proof expires before or during its final authorization check.');

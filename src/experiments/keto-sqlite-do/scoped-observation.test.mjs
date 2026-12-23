import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emitScopedObservation, persistScopedWitness } from './scoped-observation.js';

test('an unavailable observation sink cannot interrupt a decision', () => {
  const record = { event: 'keto.fixture.ingress', outcome: 'deny' };
  assert.doesNotThrow(() => emitScopedObservation(() => { throw Error('unavailable'); }, record));
  let received;
  emitScopedObservation(value => { received = value; }, record);
  assert.deepEqual(received, record);
});

test('witness write failures do not escape into the protected operation', async () => {
  await assert.doesNotReject(persistScopedWitness(() => { throw Error('failed'); }));
  await assert.doesNotReject(persistScopedWitness(async () => { throw Error('failed'); }));
  let persisted = false;
  await persistScopedWitness(() => { persisted = true; });
  assert.equal(persisted, true);
});

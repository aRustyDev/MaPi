import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emitScopedObservation } from './scoped-observation.js';

test('an unavailable observation sink cannot interrupt a decision', () => {
  const record = { event: 'keto.fixture.ingress', outcome: 'deny' };
  assert.doesNotThrow(() => emitScopedObservation(() => { throw Error('unavailable'); }, record));
  let received;
  emitScopedObservation(value => { received = value; }, record);
  assert.deepEqual(received, record);
});

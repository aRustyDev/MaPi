import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observeReactor } from './reactor-observation.js';

test('reactor observations are opt-in, bounded to fixed fields, and best effort', (t) => {
  const log = t.mock.method(console, 'log', () => {});
  observeReactor(false, 'start', 'initial');
  assert.equal(log.mock.callCount(), 0);
  observeReactor(true, 'start', 'initial');
  observeReactor(true, 'ready', 'initial', { memory: { buffer: new ArrayBuffer(64) } });
  observeReactor(true, 'failed', 'retry');
  assert.deepEqual(log.mock.calls.map(call => JSON.parse(call.arguments[0])), [
    { event: 'mapi.keto.reactor', phase: 'start', reason: 'initial' },
    { event: 'mapi.keto.reactor', phase: 'ready', reason: 'initial', linearMemoryBytes: 64 },
    { event: 'mapi.keto.reactor', phase: 'failed', reason: 'retry' },
  ]);
  log.mock.mockImplementation(() => { throw Error('private log error'); });
  assert.doesNotThrow(() => observeReactor(true, 'start', 'quota'));
  assert.doesNotThrow(() => observeReactor(true, 'ready', 'quota', {}));
});

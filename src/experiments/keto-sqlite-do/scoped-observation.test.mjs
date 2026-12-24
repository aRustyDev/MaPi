import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spawnSync } from 'node:child_process';
import { emitScopedObservation, persistScopedWitness } from './scoped-observation.js';

test('an unavailable observation sink cannot interrupt a decision', () => {
  const record = { event: 'keto.fixture.ingress', outcome: 'deny' };
  assert.doesNotThrow(() => emitScopedObservation(() => { throw Error('unavailable'); }, record));
  let received;
  emitScopedObservation(value => { received = value; }, record);
  assert.deepEqual(received, record);
});

test('asynchronously rejected diagnostics do not escape a strict process', () => {
  const moduleUrl = new URL('./scoped-observation.js', import.meta.url).href;
  const program = `import { emitScopedObservation } from ${JSON.stringify(moduleUrl)};\n` +
    `emitScopedObservation(async () => { throw Error('private-sentinel'); }, {});\n` +
    `await new Promise(resolve => setTimeout(resolve, 10));`;
  const result = spawnSync(process.execPath, ['--unhandled-rejections=strict', '--input-type=module', '-e', program],
    { encoding: 'utf8', timeout: 2000 });
  assert.equal(result.status, 0);
  assert.doesNotMatch(result.stderr, /private-sentinel/);
});

test('witness write failures do not escape into the protected operation', async () => {
  await assert.doesNotReject(persistScopedWitness(() => { throw Error('failed'); }));
  await assert.doesNotReject(persistScopedWitness(async () => { throw Error('failed'); }));
  let persisted = false;
  await persistScopedWitness(() => { persisted = true; });
  assert.equal(persisted, true);
});

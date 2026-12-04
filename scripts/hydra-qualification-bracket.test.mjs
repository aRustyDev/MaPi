import test from 'node:test';
import assert from 'node:assert/strict';
import { bracketQualification } from './hydra-qualification-bracket.mjs';

test('qualification snapshots bracket the journey and fail on changed evidence', async () => {
  const calls = [];
  const good = { snapshot: async () => { calls.push('snapshot'); return { deployment: 'selected', binding: 'selected' }; },
    journey: async () => { calls.push('journey'); return { result: 'passed' }; },
    fingerprint: async () => { calls.push('fingerprint'); return ['same']; } };
  const output = await bracketQualification(good);
  assert.deepEqual(calls, ['fingerprint', 'snapshot', 'journey', 'snapshot', 'fingerprint']);
  assert.match(output.snapshotSha256, /^[a-f0-9]{64}$/);
  let count = 0;
  await assert.rejects(bracketQualification({ ...good, snapshot: async () => ({ deployment: ++count }) }), /provenance changed/);
  count = 0;
  await assert.rejects(bracketQualification({ ...good, fingerprint: async () => [++count] }), /inputs changed/);
});

test('preflight failure prevents the journey and postflight runs after journey failure', async () => {
  let ran = false;
  await assert.rejects(bracketQualification({ fingerprint: async () => [], snapshot: async () => { throw Error('preflight'); },
    journey: async () => { ran = true; } }), /preflight/);
  assert.equal(ran, false);
  let snapshots = 0;
  await assert.rejects(bracketQualification({ fingerprint: async () => [], snapshot: async () => { snapshots++; return {}; },
    journey: async () => { throw Error('journey'); } }), /journey/);
  assert.equal(snapshots, 2);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { scoreWorkload, syntheticObservations, workloadPlan } from './workload.mjs';

test('plans 97 unique observations in seven ordered phases with exact mixed batches', () => {
  const { schedule } = workloadPlan();
  const phases = Map.groupBy(schedule, ({ phase }) => phase);
  assert.deepEqual([...phases].map(([name, rows]) => [name, rows.length]), [
    ['first-discovery', 1],
    ['sequential-discovery', 12],
    ['sequential-jwks', 12],
    ['sequential-refresh', 12],
    ['mixed-1', 20],
    ['mixed-2', 20],
    ['mixed-4', 20],
  ]);
  assert.equal(new Set(schedule.map(({ id }) => id)).size, 97);
  for (const concurrency of [1, 2, 4]) {
    const rows = phases.get(`mixed-${concurrency}`);
    assert.deepEqual(rows.map(({ route }) => route), Array.from({ length: 20 }, (_, index) =>
      index % 2 === 0 ? 'discovery' : 'jwks'));
    for (const batch of Map.groupBy(rows, (row) => row.batch).values()) {
      assert.equal(batch.length, concurrency);
      assert.ok(batch.every((row) => row.concurrency === concurrency));
    }
  }
});

test('uses nearest-rank p95 and enforces inclusive latency and exclusive byte bounds', () => {
  const input = syntheticObservations();
  input.observations.find(({ id }) => id === 'first-discovery/1').elapsedMs = 5_000;
  input.observations.find(({ id }) => id === 'sequential-discovery/1').elapsedMs = 2_000;
  input.observations.find(({ id }) => id === 'sequential-refresh/1').elapsedMs = 3_000;
  input.uploadBytes.issuer = 55 * 1024 * 1024 - 1;
  assert.equal(scoreWorkload(input).workloadChecksPassed, true);

  input.observations.find(({ id }) => id === 'sequential-discovery/1').elapsedMs += 1;
  input.uploadBytes.issuer += 1;
  input.confirmedMemoryResets = 1;
  const score = scoreWorkload(input);
  assert.equal(score.workloadChecksPassed, false);
  assert.deepEqual(score.checks.filter(({ status }) => status === 'exceeded')
    .map(({ metric }) => metric), ['sequentialDiscoveryP95Ms', 'confirmedMemoryResets', 'issuerUploadBytes']);
});

test('incomplete samples, failed requests and unavailable telemetry cannot pass', () => {
  const input = syntheticObservations();
  input.confirmedMemoryResets = null;
  input.observations.find(({ id }) => id === 'sequential-refresh/1').outcome = 'canceled';
  input.observations.pop();
  const score = scoreWorkload(input);
  assert.equal(score.workloadChecksPassed, false);
  assert.deepEqual(score.missing, ['mixed-4/20']);
  assert.deepEqual(score.unsuccessful, [{ id: 'sequential-refresh/1', outcome: 'canceled' }]);
  assert.deepEqual(score.checks.filter(({ status }) => status === 'missing')
    .map(({ metric }) => metric), ['sequentialRefreshP95Ms', 'confirmedMemoryResets']);
});

test('rejects duplicate or unrelated observations and invalid counts', () => {
  const input = syntheticObservations();
  const [first] = input.observations;
  assert.throws(() => scoreWorkload({ ...input, observations: [first, first] }), /duplicate/);
  assert.throws(() => scoreWorkload({ ...input, observations: [{ ...first, id: 'unrelated' }] }), /case ID/);
  assert.throws(() => scoreWorkload({ ...input, confirmedMemoryResets: -1 }), /reset count/);
});

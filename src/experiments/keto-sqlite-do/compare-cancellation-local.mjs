import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const runner = fileURLToPath(new URL('./test-cancellation-local.mjs', import.meta.url));
const rounds = [];
for (let i = 0; i < 3; i++) {
  const pair = {};
  for (const arm of i % 2 ? ['restart','sync'] : ['sync','restart']) {
    const sample = JSON.parse(execFileSync(process.execPath, [runner, '--sample', arm],
      { encoding:'utf8' }));
    assert.equal(sample.arm, arm);
    for (const row of sample.rows) {
      assert.ok(row.allowed && row.status === 200 && row.traps === 0);
      assert.equal(row.restarts, arm === 'sync' ? 0 : 1);
      assert.equal(row.unwinds, row.restarts);
      assert.ok(row.initMs >= 0 && row.invokeMs >= 0 && row.hostMs >= 0 && row.memory > 0);
    }
    pair[arm] = sample;
  }
  pair.sync.rows.forEach((baseline, j) => {
    const other = pair.restart.rows[j];
    assert.equal(other.queries, baseline.queries + 1);
    assert.equal(other.allowed, baseline.allowed);
    assert.ok(other.rows <= 1000 && other.requestBytes <= 65536);
  });
  rounds.push(pair);
}
const summaries = {};
for (const arm of ['sync','restart']) {
  const rows = rounds.flatMap(pair => pair[arm].rows.slice(1));
  const times = rows.map(row => row.rpcMs).sort((a,b) => a-b);
  summaries[arm] = {
    firstMs: rounds.map(pair => pair[arm].rows[0].rpcMs),
    warm: rows.length, p50Ms:times[Math.ceil(times.length*0.5)-1],
    p95Ms:times[Math.ceil(times.length*0.95)-1],
    maxLinearBytes:Math.max(...rows.map(row => row.memory)),
    warmQueries:rows.reduce((n,row) => n+row.queries, 0),
  };
}
console.log(JSON.stringify({event:'keto.local.comparison', summaries, rounds}));

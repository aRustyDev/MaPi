import { test } from 'node:test';
import assert from 'node:assert/strict';
import { run } from './talos-admission-runner.mjs';

const clean = (decision) => ({ decision, dispatches: 0, mutations: 0, successAudits: 0 });
function fixture() {
  const steps = [];
  return { target: 'local-fixture', revision: 'abcdef0', cases: [{ name: 'denial', expect: 'deny' }], steps,
    async preflight() { steps.push('preflight'); },
    async check() { steps.push('check'); return clean('deny'); },
    async hold() { steps.push('hold'); return {}; },
    async revoke() { steps.push('revoke'); return {}; },
    async release() { steps.push('release'); return clean('deny'); },
    async probe() { steps.push('probe'); return clean('deny'); },
  };
}
test('runner orders hold, acknowledged revoke and release before bounded probes', async () => {
  const f = fixture(); const result = await run(f, { iterations: 4, concurrency: 2 });
  assert.deepEqual(f.steps.slice(0, 5), ['preflight', 'check', 'hold', 'revoke', 'release']);
  assert.equal(f.steps.filter(x => x === 'probe').length, 4);
  assert.equal(result.probes, 4);
});
test('invalid inputs and failed preflight stop before traffic', async () => {
  const f = fixture();
  await assert.rejects(run(f, { iterations: 0 }));
  assert.deepEqual(f.steps, []);
  f.preflight = async () => { throw new Error('missing input'); };
  await assert.rejects(run(f));
  assert.deepEqual(f.steps, []);
});
test('rejects denied side effects and a stale held request that dispatches', async () => {
  const f = fixture(); f.check = async () => ({ ...clean('deny'), mutations: 1 });
  await assert.rejects(run(f));
  f.check = async () => clean('deny'); f.release = async () => ({ ...clean('deny'), dispatches: 1 });
  await assert.rejects(run(f));
});

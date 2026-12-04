import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const state = mkdtempSync(resolve(tmpdir(), 'keto-admin-fixture-'));
const run = randomUUID();
try {
  const execute = phase => {
    const child = spawnSync(process.execPath, [resolve(here, 'smoke.mjs'), phase, run], {
      env: {...process.env, ADMIN_FIXTURE_LOCAL: '1', ADMIN_FIXTURE_STATE: state},
      encoding: 'utf8',
    });
    assert.equal(child.status, 0, `${phase}: ${child.error || child.stderr || child.stdout}`);
    const result = JSON.parse(child.stdout.trim());
    assert.equal(result.ok, true);
    assert.equal(result.run, run);
    assert.equal(result.phase, phase);
    assert.deepEqual(result.heldRace, {completed:true, allowed:false, grant:false, audit:false, receipt:false});
    return {receipt: result.receipt, deleteReceipt: result.deleteReceipt};
  };
  const initial = execute('initial');
  assert.deepEqual(execute('redeploy'), initial);
  console.log('Private Admin fixture passed local service-binding and workerd restart checks.');
} finally {
  rmSync(state, {recursive: true, force: true});
}

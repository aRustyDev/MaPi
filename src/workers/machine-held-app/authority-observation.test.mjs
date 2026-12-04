import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observeAuthorities, afterRevocation } from './authority-observation.mjs';
const boot = '11111111-1111-4111-8111-111111111111';
const evidence = (changes = 0) => ({ bootId: boot, changes, schemaDigest: 'a'.repeat(64), alarmScheduled: false });
const row = () => ({ talos: { ...evidence(), revokeCheckpoint: null }, keto: evidence() });

test('accepts exactly two fixed authority observations and rejects malformed fields', async () => {
  const result = await observeAuthorities(async () => row());
  assert.equal(result.talos.length, 2); assert.equal(result.keto.length, 2);
  for (const bad of [{ ...row(), extra: 1 }, { ...row(), talos: { ...row().talos, alarmScheduled: 1 } }, { ...row(), keto: { ...row().keto, changes: -1 } }, { ...row(), talos: { ...row().talos, revokeCheckpoint: -1 } }]) {
    await assert.rejects(observeAuthorities(async i => i === 0 ? bad : row()));
  }
});

test('revoke checkpoint rebases only target writes after both denied requests', async () => {
  const before = await observeAuthorities(async () => row());
  const after = structuredClone(before); after.talos[0].changes = 3; after.talos[0].revokeCheckpoint = 3;
  assert.deepEqual(afterRevocation(before, after, 0), after);
  for (const mutate of [
    x => { x.talos[0].changes++; }, x => { x.talos[1].changes++; }, x => { x.keto[0].changes++; },
    x => { x.keto[1].alarmScheduled = true; }, x => { x.talos[0].schemaDigest = 'b'.repeat(64); },
    x => { x.talos[0].bootId = '22222222-2222-4222-8222-222222222222'; },
    x => { x.talos[0].revokeCheckpoint = 0; },
  ]) { const wrong = structuredClone(after); mutate(wrong); assert.throws(() => afterRevocation(before, wrong, 0)); }
  assert.equal(before.talos[0].changes, 0);
});

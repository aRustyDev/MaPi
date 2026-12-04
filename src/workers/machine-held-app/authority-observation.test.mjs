import { test } from 'node:test';
import assert from 'node:assert/strict';
import { observeAuthorities, afterRevocation } from './authority-observation.mjs';
const boot = n => `${String(n).repeat(8)}-1111-4111-8111-111111111111`;
const evidence = n => ({ bootId: boot(n), changes: 0, schemaDigest: 'a'.repeat(64), alarmScheduled: false });
const row = index => ({ talos: { ...evidence(index + 1), revokeCheckpoint: null }, keto: evidence(index + 3) });

test('accepts exactly two fixed authority observations and rejects malformed fields', async () => {
  const result = await observeAuthorities(async i => row(i));
  assert.equal(result.talos.length, 2); assert.equal(result.keto.length, 2);
  for (const bad of [{ ...row(0), extra: 1 }, { ...row(0), talos: { ...row(0).talos, alarmScheduled: 1 } }, { ...row(0), keto: { ...row(0).keto, changes: -1 } }, { ...row(0), talos: { ...row(0).talos, revokeCheckpoint: -1 } }, { ...row(0), talos: { ...row(0).talos, revokeCheckpoint: 1 } }]) {
    await assert.rejects(observeAuthorities(async i => i === 0 ? bad : row(i)));
  }
});

test('revoke checkpoint rebases only target writes after both denied requests', async () => {
  const before = await observeAuthorities(async i => row(i));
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

test('rejects aliasing between either projects or authority types', async () => {
  for (const [left, right] of [['talos', 'talos'], ['keto', 'keto'], ['talos', 'keto']]) {
    const rows = [row(0), row(1)];
    rows[1][right].bootId = rows[0][left].bootId;
    await assert.rejects(observeAuthorities(async i => rows[i]), /not distinct/);
  }
});

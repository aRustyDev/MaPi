// Run the private fixture through provided product and control transports.
// Only numeric counts and response comparisons leave this caller.
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { receiptFixtureKey } from './receipt-scope.mjs';

export async function verifyReceiptLifecycle({ run, target, alternate, identifier, mutate, control, checkpoint }) {
  async function command(body, status = 200) {
    const response = await control(body);
    assert.equal(response.status, status, body.action);
    if (response.status !== 200) return null;
    const result = await response.json();
    assert.ok(result && typeof result === 'object', 'Missing receipt control result');
    return result;
  }

  async function observe(scenario) {
    return command({ action: 'observe', scenario });
  }

  async function restart(before, scenario) {
    const nonce = randomUUID().replaceAll('-', '');
    assert.deepEqual(await command({ action: 'restart-proof', nonce }), {
      restarted: false, ownerGeneration: before.ownerGeneration,
    });
    let proved = false;
    try {
      await command({ action: 'restart', nonce }, 503);
      const proof = await command({ action: 'restart-proof', nonce });
      assert.deepEqual(proof, { restarted: true, ownerGeneration: before.ownerGeneration });
      proved = true;
      assert.deepEqual(await observe(scenario), before, 'committed effects after restart');
      return proof;
    } finally {
      const cleanup = await command({ action: 'clear-restart', nonce });
      if (proved) assert.deepEqual(cleanup, { cleared: true });
    }
  }

  async function attempt(scenario, locator, expected) {
    const response = await mutate(receiptFixtureKey(run, scenario), locator);
    assert.equal(response.status, expected, scenario);
    if (expected === 201) {
      const text = await response.text();
      const { id } = JSON.parse(text);
      assert.ok(/^asgn_[A-Za-z0-9_-]+$/.test(id), 'expected synthetic grant ID');
      return { id, digest: createHash('sha256').update(text).digest('hex') };
    }
    if (expected === 202 || expected === 204) assert.equal((await response.arrayBuffer()).byteLength, 0, scenario);
    else await response.body?.cancel();
    return null;
  }

  function expected(before, { active = 0, revoked = 0, granted = 0, revokeAudits = 0, receipt } = {}) {
    const result = structuredClone(before);
    for (const key of ['project', 'target']) {
      result[key].active += active;
      result[key].revoked += revoked;
    }
    for (const key of ['projectAudits', 'targetAudits']) {
      result[key].granted += granted;
      result[key].revoked += revokeAudits;
    }
    if (receipt) {
      result.receipts[receipt]++;
      result.receipts.total++;
      result.receipts.committing++;
    }
    return result;
  }

  async function observeCommit(scenario, locator, status, delta) {
    const before = await observe(scenario);
    const initial = await attempt(scenario, locator, status);
    const committed = await observe(scenario);
    assert.deepEqual(committed, expected(before, delta));
    return { before, initial, committed };
  }

  async function withRestart(label, scenario, locator, status, delta) {
    const { before, initial, committed } = await observeCommit(scenario, locator, status, delta);
    const proof = await restart(committed, scenario);
    const replay = await attempt(scenario, locator, status);
    const afterReplay = await observe(scenario);
    assert.ok(replay?.digest === initial?.digest, 'replay body equivalence');
    assert.deepEqual(afterReplay, committed);
    await checkpoint({ label, initialStatus: status, replayStatus: status, bodyMatched: true, proof,
      before, committed, afterReplay });
    return initial?.id;
  }

  const targetLocator = { user: { user_id: target } };
  const createDelta = { active: 1, granted: 1, receipt: 'create201' };
  const deleteDelta = { active: -1, revoked: 1, revokeAudits: 1, receipt: 'delete204' };
  const initialPrimary = await observe('primary');
  assert.deepEqual(initialPrimary.target, { active: 0, revoked: 0 });
  assert.equal(initialPrimary.receipts.total, 0);
  const primary = await withRestart('keyed ID create', 'primary', targetLocator, 201, createDelta);
  const beforeChanged = await observe('primary');
  await attempt('primary', { user: { user_id: alternate } }, 409);
  const afterChanged = await observe('primary');
  assert.deepEqual(afterChanged, beforeChanged);
  await checkpoint({ label: 'changed create target', status: 409, before: beforeChanged, after: afterChanged });

  await withRestart('known-grant delete with create key', 'primary', { grantId: primary }, 204, deleteDelta);

  async function withRollback(label, fault, locator, successStatus, delta) {
    const before = await observe('rollback');
    let afterFailure;
    try {
      assert.deepEqual(await command(fault), { armed: true });
      await attempt('rollback', locator, 500);
      afterFailure = await observe('rollback');
      assert.deepEqual(afterFailure, before);
    } finally {
      assert.deepEqual(await command({ action: 'disarm' }), { armed: false });
    }
    const retry = await attempt('rollback', locator, successStatus);
    const afterRetry = await observe('rollback');
    assert.deepEqual(afterRetry, expected(before, delta));
    await checkpoint({ label, failureStatus: 500, retryStatus: successStatus, before, afterFailure, afterRetry });
    return retry?.id;
  }

  const rollbackGrant = await withRollback('create receipt persistence rollback', { action: 'arm-create' },
    targetLocator, 201, createDelta);
  await withRollback('delete receipt persistence rollback', { action: 'arm-delete', grantId: rollbackGrant },
    { grantId: rollbackGrant }, 204, deleteDelta);

  await withRestart('resolved identifier', 'resolved', { user: { identifier } }, 202,
    { ...createDelta, receipt: 'create202' });
  await withRestart('duplicate identifier', 'duplicate', { user: { identifier } }, 202, { receipt: 'create202' });
  await withRestart('unresolved identifier', 'unresolved', {
    user: { identifier: `missing-${run}@example.test` },
  }, 202, { receipt: 'create202' });
}

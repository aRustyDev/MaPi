import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { verifyReceiptLifecycle } from '../src/workers/keto-admin/receipt-cases.mjs';
import { receiptFixtureKey } from '../src/workers/keto-admin/receipt-scope.mjs';

export async function verifyIntegratedAdmin({
  alpha, beta, run, request, page, grant, revoke, audit, auth, checkpoint, currentCase, version, tokens,
}) {
  const { writer, delegate, receiptTarget, alternate } = alpha;
  const checkpointPass = row => checkpoint({ ...row, verdict: 'pass' });
  const target = { user: { user_id: receiptTarget.id } };
  const primary = receiptFixtureKey(run, 'primary');
  const mutate = (actor, locator, key) => {
    const { grantId, ...input } = locator;
    const suffix = grantId ? `/${grantId}` : '';
    return request(`${alpha.prefix}/api/v1/grants${suffix}?project_id=${alpha.id}`, {
      method: grantId ? 'DELETE' : 'POST',
      headers: key ? { ...actor.headers, 'idempotency-key': key } : actor.headers,
      json: grantId ? undefined : { relation: 'admin', ...input },
    });
  };
  const control = json => request('/receipt-lifecycle', {
    method: 'POST', headers: auth(tokens.receipts), json,
  });
  async function command(body, status = 200) {
    const response = await control(body);
    assert.equal(response.status, status);
    return status === 200 ? response.json() : undefined;
  }
  const observe = () => command({ action: 'observe', scenario: 'primary' });
  async function storage(action) {
    const reply = await request('/integrated-storage', { method: 'POST', headers: auth(tokens.fixture), json: { action } });
    assert.equal(reply.status, 200);
    const { controlVersion, ...observation } = await reply.json();
    assert.equal(controlVersion, version.controlVersion);
    return observation;
  }

  currentCase('CSRF and authoritative counts');
  const clean = await observe();
  assert.deepEqual(clean.target, { active: 0, revoked: 0 });
  assert.deepEqual(clean.targetAudits, { granted: 0, revoked: 0 });
  const delegation = await grant(alpha, delegate.id, writer.headers, 'admin');
  const { 'x-zitadel-csrf': _csrf, ...without } = writer.headers;
  for (const [label, headers] of [['missing', without], ['invalid', { ...without, 'x-zitadel-csrf': 'invalid' }]]) {
    const before = await observe();
    assert.equal((await mutate({ headers }, target, primary)).status, 403);
    assert.equal((await mutate({ headers }, { grantId: delegation }, primary)).status, 403);
    const after = await observe();
    assert.deepEqual(after, before);
    await audit(alpha, delegation, 0);
    await checkpointPass({ case: `CSRF ${label}`, create: 403, delete: 403, unchanged: true, receiptCount: after.receipts.total });
  }

  currentCase('Held allow after acknowledged revoke');
  async function race(phase, ticket) {
    const response = await request(`/race/${phase}`, {
      method: 'POST', headers: auth(tokens.race), json: ticket ? { ticket } : {}, timeout: 5_000,
    });
    assert.equal(response.status, 200);
    return response.json();
  }
  const { ticket } = await race('arm');
  const pending = mutate(delegate, target);
  pending.catch(() => {});
  let held = false;
  try {
    for (let attempt = 0; attempt < 80; attempt++) {
      const { phase } = await race('state', ticket);
      if (phase === 'held') { held = true; break; }
      assert.equal(phase, 'armed');
      await delay(100);
    }
    assert(held, 'A3 evaluator did not hold an allow');
    await revoke(alpha, delegation);
    await audit(alpha, delegation, 1);
    assert.equal((await race('release', ticket)).phase, 'released');
    assert.equal((await pending).status, 404);
  } finally {
    if (held) {
      const state = await race('state', ticket).catch(() => ({}));
      if (state.phase === 'held') await race('release', ticket);
    }
    await pending.catch(() => {});
  }
  await page('First fresh delegated listing after revoke', alpha, delegate, { status: 404 });
  assert.deepEqual(await observe(), {
    ...clean,
    project: { active: clean.project.active, revoked: clean.project.revoked + 1 },
    projectAudits: { granted: clean.projectAudits.granted + 1, revoked: clean.projectAudits.revoked + 1 },
  });
  assert.equal((await request(`${alpha.prefix}/app`, { headers: { cookie: delegate.headers.cookie } })).status, 200);
  await checkpointPass({ case: 'Held allow failed at commit', result: 404, target: clean.target, targetAudits: clean.targetAudits,
    delegationAudit: { granted: 1, revoked: 1 }, originalSession: 200 });

  for (const action of ['list', 'create']) {
    currentCase(`Storage unavailable during ${action}`);
    const before = await observe();
    try {
      assert.deepEqual(await storage(`fail-${action}`), { armed: action });
      await page(`Beta healthy during Alpha ${action} storage fault`, beta, beta.reader, { expected: ['B', 'C'] });
      if (action === 'list') await page('Snapshot storage unavailable list', alpha, writer, { status: 503 });
      else {
        const reply = await mutate(writer, target, primary);
        assert.equal(reply.status, 503);
        assert.equal((await reply.text()).length, 0);
      }
      assert.deepEqual(await storage('storage-proof'), { action, hits: 1, expired: false });
      const after = await observe();
      assert.deepEqual(after, before);
      await checkpointPass({ case: `Snapshot storage failure ${action}`, status: 503, hits: 1, countsUnchanged: true });
    } finally {
      assert.deepEqual(await storage('storage-clear'), { cleared: true });
    }
  }
  await page('Healthy storage control', alpha, writer, { expected: ['A', 'B'], next: true });

  currentCase('B3 receipt replay, exact counts, restart, and rollback');
  await verifyReceiptLifecycle({
    run, target: receiptTarget.id, alternate: alternate.id, identifier: receiptTarget.email, control,
    mutate: (key, locator) => mutate(writer, locator, key),
    checkpoint: row => checkpointPass({ ...row, lane: 'B3' }),
  });
  currentCase('First delegated read after acknowledged owner restart');
  const nonce = randomUUID().replaceAll('-', '');
  const before = await observe();
  const noRestart = await command({ action: 'restart-proof', nonce });
  assert.equal(noRestart.restarted, false);
  try {
    await command({ action: 'restart', nonce }, 503);
    let proof;
    for (let attempt = 0; attempt < 20; attempt++) {
      proof = await command({ action: 'restart-proof', nonce });
      if (proof.restarted) break;
      await delay(100);
    }
    assert.deepEqual(proof, { restarted: true, ownerGeneration: before.ownerGeneration });
    await page('First delegated listing after owner restart', alpha, delegate, { status: 404 });
    assert.equal((await request(`${alpha.prefix}/app`, { headers: { cookie: delegate.headers.cookie } })).status, 200);
    assert.deepEqual(await observe(), before);
    await checkpointPass({ case: 'Revocation and session after acknowledged restart', proof, denial: 404, session: 200 });
  } finally {
    assert.equal((await command({ action: 'clear-restart' })).cleared, true);
  }
}

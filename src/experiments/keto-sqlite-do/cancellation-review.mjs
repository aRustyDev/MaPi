import assert from 'node:assert/strict';

const finite = value => Number.isFinite(value) && value >= 0;
const noEffects = [0, 0, 0];
const unsafe = /redaction-sentinel|bearer |__Host-zitadel_session|credential|cookie|@|https?:|proj_|user_|grant_|[?&]project_id=/i;

export function safeCapture(text) {
  // Never include a rejected sample in an assertion message.
  if (unsafe.test(text)) throw Error('unsafe local capture');
}

export function publicationProbe() {
  const events = [];
  let lost = 0;
  function observe(row) {
    try {
      if (row.operation === 'withheld') throw Error('redaction-sentinel');
      // Copy allowlisted fields only, even for a failing request.
      events.push({ event:'keto.local.admin', trace:row.trace, operation:row.operation,
        status:row.status, decisionMs:row.decisionMs, attempts:row.spans.length });
    } catch { lost++; }
  }
  function verify() {
    assert.equal(lost, 1);
    assert.deepEqual(events.map(e => e.operation), labels.filter(op => op !== 'withheld'));
    safeCapture(JSON.stringify(events));
    return {lost, events};
  }
  return { observe, verify };
}

const labels = [
  'hot', 'neighbor', 'neighbor', 'neighbor',
  'foreign-project', 'wrong-session', 'foreign-tenant', 'wrong-session',
  'recovered', 'grant', 'delegate-before', 'withheld', 'pre-retry',
  'reconcile', 'post-retry', 'owner-after', 'neighbor-after',
];

// Check both the public outcome and the admission boundary. An absent HTTP
// observation, an unauthorized setup or a missing positive control is a failure.
export function reviewAdmin(traces) {
  safeCapture(JSON.stringify(traces));
  assert.deepEqual(traces.map(row => row.operation), labels);
  assert.equal(new Set(traces.map(t => t.trace)).size, labels.length);
  const attempts = traces.flatMap(t => t.spans);
  const hops = attempts.filter(a => a.completed).map(a => a.hop);
  assert.equal(new Set(hops).size, hops.length);
  for (const [i, row] of traces.entries()) {
    const op = labels[i];
    assert.equal(row.dispatches, row.spans.reduce((n,s) => n+s.dispatches, 0));
    assert.equal(row.snapshotReads, row.spans.reduce((n,s) => n+s.snapshotReads, 0));
    assert.equal(row.method, op === 'grant' ? 'POST' :
      ['withheld', 'reconcile'].includes(op) ? 'DELETE' : 'GET');
    assert.ok(finite(row.decisionMs) && row.ownerLookups > 0);
    if (op.startsWith('foreign-')) {
      assert.equal(row.status, 403);
      assert.equal(row.dispatches, 0);
      assert.equal(row.snapshotReads, 0);
      assert.deepEqual(row.spans, []); // trusted routing, no owner handler
      continue;
    }
    if (['wrong-session', 'pre-retry', 'post-retry'].includes(op)) {
      assert.ok((op === 'wrong-session' ? [401,403,404] : [403,404]).includes(row.status));
      assert.equal(row.spans.length, 1);
      const [denied] = row.spans;
      assert.equal(denied.status, row.status);
      assert.equal(denied.dispatches, 0);
      assert.equal(denied.snapshotReads, 0);
      assert.deepEqual(denied.deltas, noEffects);
      continue;
    }
    assert.deepEqual(row.spans.map(a => a.mode), ['deadline','held','recovery']);
    const [deadline, held, recovery] = row.spans;
    for (const sample of [deadline, held]) {
      assert.equal(sample.status, 503);
      assert.equal(sample.empty, true);
      assert.deepEqual(sample.deltas, noEffects);
    }
    assert.ok(deadline.expired && deadline.dispatches === 0);
    assert.ok(held.observed);
    for (const sample of [held, recovery]) {
      assert.ok(sample.completed && sample.snapshotReads > 0 && sample.dispatches === 1);
      assert.match(sample.hop, /^[a-f0-9-]{36}$/);
      assert.ok(finite(sample.evaluatorMs) && finite(sample.elapsedMs));
    }
    assert.equal(recovery.status, op === 'grant' ? 201 : row.method === 'DELETE' ? 204 : 200);
    assert.equal(Boolean(recovery.withheld), op === 'withheld');
    assert.equal(row.status, op === 'withheld' ? 503 : recovery.status);
    assert.deepEqual(recovery.deltas, op === 'grant' ? [1,1,1] : op === 'withheld' ? [0,1,1] : noEffects);
  }
  assert.ok(attempts.every(a => finite(a.durationMs)));
  return {
    requests: traces.length, attempts: attempts.length, privateCompletions: hops.length,
    snapshotReads: attempts.reduce((n,a) => n+a.snapshotReads, 0),
    foreignDenials: traces.filter(t => t.operation.startsWith('foreign-')).length,
    injectedDeadlineCount: attempts.filter(a => a.expired).length,
    privateTimeoutRate: { timedOut:attempts.filter(a => a.dispatches && !a.completed).length,
      dispatched:attempts.reduce((n,a) => n+a.dispatches, 0) },
    postRevokeAllows: traces.filter(t => ['pre-retry','post-retry'].includes(t.operation) && t.status === 200).length,
    revokeRetries: traces.filter(t => t.operation === 'reconcile').length,
  };
}

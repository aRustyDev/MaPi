// Reconcile a reviewer-owned outer binding observation with the graph-owned
// journal and the physical database which supplied each row.
export function validateIndependentAccess(attempts, graphRows, observations, dispatches) {
  if (observations.length !== attempts.length || dispatches.length !== attempts.length) throw Error('observer count mismatch');
  const attemptsSeen = new Set();
  const expectedByIdentity = new Map();
  const groups = { alpha: 'alpha', bob: 'alpha', beta: 'beta', gamma: 'gamma', delta: 'delta', epsilon: 'epsilon' };
  for (const [index, attempt] of attempts.entries()) {
    const found = observations.filter(row => row.attempt === attempt.observerAttempt);
    if (found.length !== 1 || attemptsSeen.has(attempt.observerAttempt)) throw Error('observer attempt mismatch');
    attemptsSeen.add(attempt.observerAttempt);
    const row = found[0];
    if (typeof row.expected !== 'string' || !/^[0-9a-f]{64}$/.test(row.expected)) throw Error('observer graph id invalid');
    const group = groups[attempt.identity];
    if (!group) throw Error('observer identity mismatch');
    const existing = expectedByIdentity.get(group);
    if (existing && existing !== row.expected) throw Error('observer identity mismatch');
    expectedByIdentity.set(group, row.expected);
    let calls;
    try { calls = JSON.parse(row.calls); } catch { throw Error('observer calls invalid'); }
    if (!Array.isArray(calls)) throw Error('observer calls invalid');
    if (!dispatches[index]) {
      if (calls.length) throw Error('access before scope denial');
      continue;
    }
    if (calls.length !== 2 || calls[0].phase !== 'binding' || calls[1].phase !== 'read' ||
        calls[1].method !== 'observedCheck' || calls.some(call => call.id !== row.expected)) {
      throw Error('observer access mismatch');
    }
    const graph = graphRows.filter(entry => entry.trace === attempt.trace);
    if (graph.length !== 1 || graph[0].database !== row.expected) throw Error('graph database mismatch');
  }
  // The fixture's alpha, beta, gamma, delta and epsilon names denote separate
  // graph objects. These are synthetic identities, not production principals.
  if (new Set(expectedByIdentity.values()).size !== expectedByIdentity.size) throw Error('observer graph partition mismatch');
}

import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const hex = /^[0-9a-f]{64}$/;
function exact(row, keys) {
  return row !== null && typeof row === 'object' && !Array.isArray(row) &&
    Object.keys(row).length === keys.length && keys.every(key => Object.hasOwn(row, key));
}

function checkReceipt(receipts, source, ref, fields) {
  const matches = receipts.filter(row => row.source === source && row.ref === ref);
  if (matches.length !== 1) throw Error('witness receipt mismatch');
  const [row] = matches;
  if (!exact(row, ['event', 'source', 'ref', 'status', 'digest']) ||
      row.event !== 'keto.fixture.settlement' || row.status !== 'synced' ||
      row.digest !== createHash('sha256').update(JSON.stringify(fields)).digest('hex')) {
    throw Error('witness receipt mismatch');
  }
}

// Only accept the byte representation written by the fixture. This rejects
// shadowed keys, extras, escaped names and noncanonical values at every depth.
function checkCalls(row, dispatched) {
  if (typeof row.calls !== 'string' || row.calls.length > 4096) throw Error('observer calls invalid');
  if (!dispatched) {
    if (row.calls !== '[]') throw Error('access before scope denial');
    return;
  }
  const expected = JSON.stringify([
    { phase: 'binding', id: row.expected },
    { phase: 'read', id: row.expected, method: 'observedCheck', trace: row.trace },
  ]);
  if (row.calls !== expected) throw Error('observer access mismatch');
}

// The runner supplies a separate, immutable namespace reference and receipts
// captured outside both SQLite files. An insert alone cannot satisfy a check.
export function createIndependentAccessValidator(captured) {
  // Capture before collecting worker rows. A subsequent caller cannot replace
  // the comparison reference. The harness that creates this validator remains
  // trusted; its control or uninstrumented reads are not independently proved.
  if (!exact(captured, ['attempts', 'dispatches', 'ids'])) throw Error('independent reference mismatch');
  const reference = structuredClone(captured);
  return function validateIndependentAccess(attempts, graphRows, observations, dispatches, ids, receipts) {
    if (!isDeepStrictEqual(attempts, reference.attempts) ||
        !isDeepStrictEqual(dispatches, reference.dispatches) ||
        !isDeepStrictEqual(ids, reference.ids)) {
      throw Error('independent reference mismatch');
    }
    // Failed or timed out writes can leave no row at all. Preserve their
    // explicit disposition ahead of the more general missing-row diagnosis.
    if (receipts?.some(row => row.status === 'timeout')) throw Error('witness timeout');
    if (receipts?.some(row => row.status === 'failed')) throw Error('witness write failed');
    if (observations.length !== attempts.length || dispatches.length !== attempts.length) throw Error('observer count mismatch');
    if (!exact(ids, ['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'witness']) ||
        Object.values(ids).some(id => typeof id !== 'string' || !hex.test(id)) ||
        new Set(Object.values(ids)).size !== 6) throw Error('observer graph partition mismatch');
    if (!Array.isArray(receipts) || receipts.length !== attempts.length + graphRows.length) throw Error('witness receipt mismatch');
    const seen = new Set(), traces = new Set();
    for (const [index, attempt] of attempts.entries()) {
      const { observerAttempt: ref, identity, trace } = attempt;
      const found = observations.filter(row => row.attempt === ref);
      if (found.length !== 1 || !uuid.test(ref) || seen.has(ref) ||
          (trace !== null && (!uuid.test(trace) || traces.has(trace))) ||
          ![0, 1].includes(dispatches[index]) || (trace === null && dispatches[index])) {
        throw Error('observer attempt mismatch');
      }
      seen.add(ref);
      if (trace !== null) traces.add(trace);
      const row = found[0], group = identity === 'bob' ? 'alpha' : identity;
      if (!exact(row, ['attempt', 'trace', 'expected', 'calls']) || row.trace !== trace) throw Error('observer attempt mismatch');
      if (!Object.hasOwn(ids, group) || group === 'witness' || row.expected !== ids[group]) throw Error('observer identity mismatch');
      checkCalls(row, dispatches[index]);
      checkReceipt(receipts, 'observer', ref, [ref, trace, row.expected, row.calls]);
      const graph = graphRows.filter(entry => entry.trace === trace);
      if (graph.length !== dispatches[index]) throw Error('graph database mismatch');
      if (dispatches[index]) {
        const [entry] = graph;
        if (!exact(entry, ['trace', 'completed', 'callbacks', 'queries', 'database']) ||
            entry.database !== ids[group]) throw Error('graph database mismatch');
        checkReceipt(receipts, 'graph', trace, [trace, entry.completed, entry.callbacks, entry.queries, entry.database]);
      }
    }
    if (graphRows.length !== dispatches.reduce((n, d) => n + d, 0)) throw Error('graph database mismatch');
  };
}

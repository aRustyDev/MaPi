import { FRAME } from './scoped-record-parser.mjs';

// Only the runtime-owned console is supported. Arbitrary sink callbacks are
// not accepted: a callback can block synchronously or return a hostile promise.
// This local fixture does not claim isolation from a broken runtime console.
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const outcomes = ['allow', 'deny', 'unavailable'];
const stages = ['scope', 'backend', 'cancelled'];
const safeCount = n => Number.isSafeInteger(n) && n >= 0 && n <= 3600000;
function valid(record) {
  const exact = keys => Object.keys(record).length === keys.length && keys.every(key => Object.hasOwn(record, key));
  switch (record.event) {
    case 'keto.fixture.ingress':
      return exact(['event', 'trace', 'outcome', 'stage', 'durationMs', 'lookups', 'dispatches']) &&
        typeof record.trace === 'string' && uuid.test(record.trace) && outcomes.includes(record.outcome) && stages.includes(record.stage) &&
        [record.durationMs, record.lookups, record.dispatches].every(safeCount);
    case 'keto.fixture.metric':
      return exact(['event', 'outcome', 'stage']) && outcomes.includes(record.outcome) && stages.includes(record.stage);
    case 'keto.fixture.graph':
      return typeof record.trace === 'string' && uuid.test(record.trace) && (record.phase === 'dispatch'
        ? exact(['event', 'trace', 'phase'])
        : record.phase === 'return' && exact(['event', 'trace', 'phase', 'outcome']) &&
          ['completed', 'unavailable'].includes(record.outcome));
    case 'keto.fixture.unattributed':
      return exact(['event']);
    case 'keto.fixture.settlement':
      return ['graph', 'observer'].includes(record.source) &&
        typeof record.ref === 'string' && (record.ref === 'local' || uuid.test(record.ref)) &&
        (record.status === 'synced'
          ? exact(['event', 'source', 'ref', 'status', 'digest']) && typeof record.digest === 'string' && /^[0-9a-f]{64}$/.test(record.digest)
          : exact(['event', 'source', 'ref', 'status']) && ['failed', 'timeout'].includes(record.status));
    default: return false;
  }
}
export function emitScopedObservation(record) {
  try {
    if (!record || typeof record !== 'object' || Array.isArray(record)) return;
    // Read data descriptors once. Never coerce an object or serialize the
    // caller's object, accessors, prototype or inherited toJSON method.
    if (Object.getOwnPropertySymbols(record).length) return;
    const descriptors = Object.getOwnPropertyDescriptors(record);
    const safe = Object.create(null);
    for (const key of Object.keys(descriptors)) {
      const descriptor = descriptors[key];
      if (!Object.hasOwn(descriptor, 'value') || !descriptor.enumerable ||
          !['string', 'number'].includes(typeof descriptor.value)) return;
      safe[key] = descriptor.value;
    }
    if (!valid(safe)) return;
    const returned = console.log(FRAME + JSON.stringify(safe));
    // The platform console is trusted and synchronous. This additionally
    // handles an ordinary async replacement, without claiming isolation from
    // a blocking or adversarial in-process runtime implementation.
    if (returned && (typeof returned === 'object' || typeof returned === 'function')) {
      Promise.resolve(returned).then(undefined, () => {});
    }
  } catch { /* diagnostic loss */ }
}

// A failed local witness must not change the protected operation's outcome.
// The independent readback treats an absent or incomplete witness as a failure.
export async function persistScopedWitness(write) {
  try { await write(); return true; } catch { return false; }
}

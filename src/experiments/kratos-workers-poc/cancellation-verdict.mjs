// Count a database decision only at a known ordering. Client-side failure
// and "zero rows" alone cannot prove that the authority received an abort.
export function decide({hold, events, exact, bounded, browserDenied, healthyNeighbor,
  replied, delta, active, propagation, stillHeld, fenced}) {
  const index = step => events.findIndex(e => e.step === step);
  const seen = step => index(step) >= 0;
  if (!exact || !bounded || !browserDenied || !healthyNeighbor || replied ||
      !seen('stop') || !seen('browser-failed') || index('browser-failed') < index('stop')) return 'failed';
  if (hold === 'committed') {
    return seen('committed') && index('committed') < index('stop') && delta === 1 && active
      ? 'committed' : 'failed';
  }
  if (hold === 'commit-in-flight') {
    if (!stillHeld || !propagation) return 'unqualified';
    if (delta !== 0 || seen('committed')) return 'failed';
    return fenced && seen('fence-canceled') && index('fence-canceled') < index('release')
      ? 'canceled' : 'unqualified';
  }
  if (hold === 'compare-start' && index('compare-end') <= index('stop')) return 'unqualified';
  if (index(hold) < 0 || index(hold) >= index('stop')) return 'unqualified';
  return propagation && !seen('committed') && delta === 0 ? 'canceled' : 'failed';
}

// A receipt is durable evidence of a terminal fence state, not an ordering
// clock. Missing receipts cannot support either terminal conclusion.
export function checkReceipt(verdict, receipt) {
  if (verdict !== 'canceled' && verdict !== 'committed') return verdict;
  if (!receipt || !['canceled', 'committed'].includes(receipt.state) ||
      !/^[1-9][0-9]*$/.test(receipt.decision_xid ?? '')) return 'unqualified';
  return receipt.state === verdict ? verdict : 'failed';
}

// A transactional SQLite receipt proves publication, not abort delivery.
export function checkSQLiteReceipt(verdict, published) {
  if (verdict !== 'canceled' && verdict !== 'committed') return verdict;
  if (typeof published !== 'boolean') return 'unqualified';
  if ((verdict === 'canceled' && published) ||
      (verdict === 'committed' && !published)) return 'failed';
  return verdict;
}

// These ordinals share only the SQLite host invocation's local clock domain.
// Arrival order at the external observer is not a database commit timestamp.
export function checkSQLiteMarks(verdict, events) {
  if (verdict !== 'committed') return verdict;
  const names = ['sqlite-authorized', 'sqlite-last-check', 'sqlite-transaction-return'];
  const marks = names.map(name => events.filter(event => event.step === name));
  if (marks.some(group => group.length !== 1)) return 'unqualified';
  const ordinals = marks.map(group => group[0].ordinal);
  if (!ordinals.every(Number.isSafeInteger)) return 'unqualified';
  return ordinals[0] < ordinals[1] && ordinals[1] < ordinals[2] ? verdict : 'failed';
}

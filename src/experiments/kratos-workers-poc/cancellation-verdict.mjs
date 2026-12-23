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

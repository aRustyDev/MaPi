const id = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;

// Legacy journals have no holds. A hold belongs to an issued key and cannot
// be recorded done until that key has a durable retirement record.
export function inspectHolds(rows) {
  const issued = new Set(), revoked = new Set(), holds = new Map();
  let invalid = false;
  for (const row of rows) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const key = `${row.fixture}:${row.keyId}`;
    if (row.event === 'issued' && [0, 1].includes(row.fixture) && id.test(row.keyId)) issued.add(key);
    if (row.event === 'revoked' && [0, 1].includes(row.fixture) && id.test(row.keyId)) revoked.add(key);
    if (typeof row.event !== 'string' || !row.event.startsWith('hold-')) continue;
    const expected = row.event === 'hold-armed' ? ['event', 'fixture', 'keyId', 'receipt'] : ['event', 'fixture', 'keyId'];
    if (!['hold-intent', 'hold-armed', 'hold-done'].includes(row.event) ||
        Object.keys(row).sort().join(',') !== expected.sort().join(',') ||
        ![0, 1].includes(row.fixture) || !id.test(row.keyId) || !issued.has(key)) {
      invalid = true; continue;
    }
    const state = holds.get(key);
    if (row.event === 'hold-intent') {
      if (state || revoked.has(key)) invalid = true;
      else holds.set(key, 'intent');
    } else if (row.event === 'hold-armed') {
      if (state !== 'intent' || !id.test(row.receipt)) invalid = true;
      else holds.set(key, 'armed');
    } else {
      if (state !== 'armed' || !revoked.has(key)) invalid = true;
      else holds.set(key, 'done');
    }
  }
  return { invalid, unresolved: [...holds.values()].filter(state => state !== 'done').length };
}

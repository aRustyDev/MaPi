// Reconcile a graph-owned durable journal against independently observed calls.
// This cannot prove that an uninstrumented graph path was never accessed.
export function validateGraphWitness(attempts, entries, expectedDispatches, expectedQueries) {
  if (attempts.length !== expectedDispatches.length) throw Error('witness attempt mismatch');
  if (expectedQueries && expectedQueries.length !== attempts.length) throw Error('witness query profile mismatch');
  const seen = new Set();
  for (const entry of entries) {
    if (seen.has(entry.trace) || entry.completed !== 1 ||
        !Number.isSafeInteger(entry.callbacks) || entry.callbacks < 0 || entry.callbacks > 512 ||
        !Number.isSafeInteger(entry.queries) || entry.queries < 0 || entry.queries > 512 || entry.queries > entry.callbacks) {
      throw Error('invalid graph witness');
    }
    seen.add(entry.trace);
  }
  if (entries.length !== expectedDispatches.reduce((a, b) => a + b, 0)) throw Error('witness count mismatch');
  for (const [i, attempt] of attempts.entries()) {
    const entry = entries.find(item => item.trace === attempt.trace);
    if (!!entry !== !!expectedDispatches[i]) throw Error('witness attribution mismatch');
    if (entry && (attempt.fault ? entry.callbacks !== 0 || entry.queries !== 0 :
        entry.queries < 1 || entry.callbacks !== entry.queries)) throw Error('witness query mismatch');
    if (expectedQueries && (entry ? entry.queries : null) !== expectedQueries[i]) throw Error('witness query profile mismatch');
  }
}

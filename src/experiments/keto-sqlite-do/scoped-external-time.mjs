// Local runner-side timing gate. Arrival times are recorded from the child
// Worker's stdout using the runner's monotonic clock, independently of the
// Worker's reported clock. This trusts the runner and does not attest a
// provider's clock, the console transport, or an independently managed sink.
export function validateExternalReceiptTimes(attempts, dispatches, arrivals, budgetNs) {
  if (!Array.isArray(attempts) || attempts.length !== dispatches.length ||
      !(arrivals instanceof Map) || typeof budgetNs !== 'bigint' || budgetNs <= 0n) {
    throw Error('external timing invalid');
  }
  for (const [index, attempt] of attempts.entries()) {
    if (typeof attempt.startedNs !== 'bigint' || ![0, 1].includes(dispatches[index])) {
      throw Error('external timing invalid');
    }
    const keys = [`observer:${attempt.observerAttempt}`];
    if (dispatches[index]) keys.push(`graph:${attempt.trace}`);
    for (const key of keys) {
      const samples = arrivals.get(key);
      if (!Array.isArray(samples) || samples.length !== 1 || typeof samples[0] !== 'bigint' ||
          samples[0] < attempt.startedNs || samples[0] - attempt.startedNs >= budgetNs) {
        throw Error('external receipt deadline');
      }
    }
  }
}

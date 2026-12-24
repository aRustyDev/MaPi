// Aggregate-only local authority instrumentation. No tuple, operation ID,
// identity, SQL, error, or input-derived label is passed to the sink.
export async function observeMutation(enabled, mutate, sink = event => console.log(JSON.stringify(event))) {
  const started = enabled ? Date.now() : 0;
  let outcome = 'unavailable';
  try {
    const result = await mutate();
    outcome = [200, 201, 204].includes(result?.status) ? 'acknowledged' : result?.status === 409 ? 'conflict' : result?.status === 400 ? 'invalid' : 'unavailable';
    return result;
  } finally {
    if (enabled) {
      const duration_ms = Math.min(3600000, Math.max(0, Date.now() - started));
      try {
        // A diagnostic sink has no authority over the mutation. Observe an
        // asynchronous rejection too, without delaying the protected result.
        Promise.resolve(sink({ event: 'keto.authority.mutation', outcome, duration_ms })).catch(() => {});
      } catch {}
    }
  }
}

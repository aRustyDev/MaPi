// Aggregate-only local authority instrumentation. No tuple, operation ID,
// identity, SQL, error, or input-derived label is passed to the sink.
export async function observeMutation(enabled, mutate, sink = event => console.log(JSON.stringify(event))) {
  const started = enabled ? Date.now() : 0;
  let outcome = 'unavailable';
  try {
    const result = await mutate();
    outcome = result?.status === 204 ? 'acknowledged' : result?.status === 409 ? 'conflict' : result?.status === 400 ? 'invalid' : 'unavailable';
    return result;
  } finally {
    if (enabled) {
      const duration_ms = Math.min(3600000, Math.max(0, Date.now() - started));
      try { sink({ event: 'keto.authority.mutation', outcome, duration_ms }); } catch {}
    }
  }
}

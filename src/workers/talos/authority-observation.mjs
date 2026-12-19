// Only bounded classifications cross the telemetry boundary; input and returned
// identities never do. Observation must not change the authorization result.
export async function observeAuthority(enabled, method, invoke) {
  const started = enabled ? performance.now() : 0;
  let outcome = 'unavailable';
  try {
    const result = await invoke();
    if (['allow', 'deny', 'unavailable'].includes(result?.decision)) outcome = result.decision;
    return result;
  } finally {
    if (enabled) {
      try {
        console.log(JSON.stringify({role: 'authority', operation: method === 'verifyMachine' ? 'verify' : 'generation', outcome, duration_ms: Math.max(0, performance.now() - started)}));
      } catch { /* telemetry failure must not affect authority */ }
    }
  }
}

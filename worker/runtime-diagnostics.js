// Log only the platform's boolean overload classification. Error messages can
// contain request details and are intentionally excluded.
export function logOverload(error, component) {
  // Diagnostics are best effort. A failed log sink or unusual error object
  // must not replace the ingress's retryable response with an exception.
  try {
    if (error?.overloaded === true) console.error(JSON.stringify({ event: 'mapi.overload', component }));
  } catch { /* Keep the original request outcome. */ }
}

const adminOperations = new Map([['POST', 'create'], ['DELETE', 'delete'], ['GET', 'list']]);
const adminOperationNames = new Set(adminOperations.values());
const adminUnavailableReasons = new Map([
  ['owner_ingress', new Set(['maintenance', 'route_unavailable', 'identity_mismatch', 'owner_unready', 'exception'])],
  ['owner_preliminary', new Set(['reactor_initialization', 'request_execution'])],
  ['snapshot', new Set(['capture', 'prepare'])],
  ['evaluator_binding', new Set(['fetch', 'http_status', 'invalid_response'])],
  ['owner_replay', new Set(['exception', 'response', 'contention'])],
]);

// Keep the marker safe to retain on its own. Exceptions and request details
// never cross this logging boundary.
export function adminUnavailableMarker(operation, phase, reason) {
  if (!adminOperationNames.has(operation) || !adminUnavailableReasons.get(phase)?.has(reason)) return;
  return { event: 'mapi.admin.unavailable', operation, phase, reason };
}

export function logAdminUnavailable(enabled, method, phase, reason) {
  if (!enabled) return;
  const marker = adminUnavailableMarker(adminOperations.get(method), phase, reason);
  if (!marker) return;
  try { console.error(JSON.stringify(marker)); }
  catch { /* Diagnostics cannot change the response. */ }
}

// Lifecycle markers are diagnostics only. Correlate repeated attempts in a
// single owner instance without exposing inputs or exception messages. A log
// sink failure must not change initialization or the application's response.
export function logReactorLifecycle(enabled, phase, bootId, objectId, attempt, initializations, wasmHighWaterBytes) {
  if (!enabled) return;
  try {
    if (phase === 'start' || phase === 'failure') {
      console.log(JSON.stringify({ event: `mapi.reactor.${phase}`, bootId, objectId, attempt }));
    } else if (phase === 'ready') {
      console.log(JSON.stringify({ event: 'mapi.reactor.ready', bootId, objectId, initialization: initializations, wasmHighWaterBytes, attempt }));
    }
  } catch { /* Observability is best-effort and cannot change business behavior. */ }
}

// Report only sampled growth, scoped to the owner instance. Logs can be lost
// and sampling at call boundaries does not observe every possible peak.
export function observeWasmHighWater(previous, bytes, enabled, bootId, objectId) {
  const highWater = Math.max(previous, bytes);
  if (enabled && highWater > previous) {
    try { console.log(JSON.stringify({ event: 'mapi.wasm.highwater', bootId, objectId, wasmHighWaterBytes: highWater })); }
    catch { /* Diagnostics must not change the application result. */ }
  }
  return highWater;
}

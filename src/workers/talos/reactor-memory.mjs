const encoder = new TextEncoder();
const decoder = new TextDecoder();

// Startup diagnostics are bounded and released once WebAssembly initialization ends.
export function bootDiagnostics(limit = 6000) {
  let text = '', collecting = true;
  return {
    write(bytes) {
      if (!collecting || text.length >= limit) return;
      text += decoder.decode(bytes.subarray(0, limit - text.length)).slice(0, limit - text.length);
    },
    take() { collecting = false; const result = text; text = ''; return result; },
  };
}

// host imports can assign memory before the Wasm initializer traps.
export function startReactor(owner, instantiate, diagnostic, log = console.error) {
  try {
    owner.reactor = instantiate();
  } catch (error) {
    owner.reactor = undefined;
    owner.memory = undefined;
    const message = diagnostic.take();
    try { log(message); } catch {} // Preserve the original instantiation failure.
    throw error;
  }
  diagnostic.take();
}

// Emit fixed, aggregate lifecycle facts only. Observation failures must never
// change initialization, and the optional number is not isolate-wide memory.
function observeReactor(phase, reason, memory, log) {
  try {
    const event = { event: 'mapi.talos.reactor', phase, reason };
    if (phase === 'ready') {
      try {
        const bytes = memory()?.byteLength;
        if (Number.isSafeInteger(bytes) && bytes >= 0) event.linearMemoryBytes = bytes;
      } catch {} // Memory measurement is optional.
    }
    log(JSON.stringify(event));
  } catch {} // Telemetry must not affect the reactor.
}

// Covers both Wasm instantiation and talos_init without introducing an await.
export function initializeReactor(owner, instantiate, initialize, diagnostic, reason, log = console.log) {
  if (reason) observeReactor('start', reason, undefined, log);
  try {
    // Opt-in observations must never forward the raw Go startup diagnostic.
    startReactor(owner, instantiate, diagnostic, reason ? () => {} : undefined);
    initialize();
  } catch (error) {
    owner.reactor = undefined;
    owner.memory = undefined;
    if (reason) observeReactor('failed', reason, undefined, log);
    throw error;
  }
  if (reason) observeReactor('ready', reason, owner.memory, log);
}

// mapi_release drops references to the pinned Go reactor's input/output slices; it does not zero Wasm memory.
export function callReactor(reactor, memory, name, input) {
  const bytes = encoder.encode(JSON.stringify(input));
  let failed = false;
  try {
    const pointer = reactor.mapi_alloc(bytes.length);
    new Uint8Array(memory(), pointer, bytes.length).set(bytes);
    bytes.fill(0);
    const packed = reactor[name]();
    const result = JSON.parse(decoder.decode(new Uint8Array(memory(), Number(packed >> 32n), Number(packed & 0xffffffffn))));
    if (result?.error) throw new Error(result.error);
    return result;
  } catch (error) {
    failed = true;
    throw error;
  } finally {
    bytes.fill(0);
    try { reactor.mapi_release(); } catch (error) { if (!failed) throw error; }
  }
}

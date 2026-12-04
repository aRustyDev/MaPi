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

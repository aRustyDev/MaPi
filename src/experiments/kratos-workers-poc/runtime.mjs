import packedMemory from './kratos.memory.txt';
import { timing } from './telemetry.mjs';

const requests = globalThis.mapiKratosRequests ??= new Map();
let initialMemory;

function memoryImage() {
  return initialMemory ??= (async () => {
    const binary = atob(packedMemory);
    const compressed = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) compressed[i] = binary.charCodeAt(i);
    const stream = new Response(compressed).body.pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  })();
}

async function deadline(work, timeout, close) {
  let timer;
  try {
    return await Promise.race([work, new Promise((_, reject) => {
      timer = setTimeout(() => { close(); reject(new Error('transport deadline')); }, Math.max(0, timeout));
    })]);
  } finally { clearTimeout(timer); }
}

export async function invokeKratos({ module, input, dsn, publicURL, uiURL, schema, secret, dial, verifier, storage = 'postgres', sqlite, signal, abortBeforeDevice = false, telemetry = false }) {
  const observations = timing(telemetry, [3, 4, 5, 6, 7, 8, 9, 10, 11, 12], undefined, storage === 'postgres' ? [9, 11] : [9, 10, 11]);
  const fixtureAbort = abortBeforeDevice ? new AbortController() : undefined;
  if (fixtureAbort) signal = signal ? AbortSignal.any([signal, fixtureAbort.signal]) : fixtureAbort.signal;
  signal?.throwIfAborted();
  const key = crypto.randomUUID();
  const sockets = new Set();
  const target = storage === 'postgres' ? new URL(dsn) : null;
  const port = target?.port || '5432';
  const host = {
    request: JSON.stringify(input), dsn, publicURL, uiURL, schema, secret, storage,
    faultDevice: input.faultDevice === true,
    signal,
    abortBeforeDevice: fixtureAbort ? () => fixtureAbort.abort() : undefined,
    sql: sqlite?.sql,
    transaction: sqlite?.transaction,
    observeSQL: telemetry && storage === 'postgres' ? (ms, failed) => observations.record(10, ms, failed) : undefined,
    async verify(password, hash) {
      const timeout = AbortSignal.timeout(60000);
      return observations.measure(4, async () => {
        const response = await verifier.fetch('http://verifier.internal/compare', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ password, hash }), signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
        });
        if (response.status === 204) return true;
        if (response.status === 401) { observations.reject(4); return false; }
        throw new Error('verifier unavailable');
      });
    },
    async generatePassword(password) {
      const timeout = AbortSignal.timeout(60000);
      return observations.measure(5, async () => {
        const response = await verifier.fetch('http://verifier.internal/generate', {
          method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ password }), signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
        });
        if (response.status !== 200) throw new Error('password generator unavailable');
        const encoded = await response.text();
        if (encoded.length > 1024 || !/^\$argon2id\$v=19\$m=\d+,t=\d+,p=\d+\$[A-Za-z0-9+/]+\$[A-Za-z0-9+/]+$/.test(encoded)) throw new Error('password generator returned an invalid hash');
        return encoded;
      });
    },
    async dial(hostname, requestedPort, timeout) {
      return observations.measure(6, async () => {
        if (hostname !== target.hostname || requestedPort !== port) throw new Error('database target outside binding');
        signal?.throwIfAborted();
        const socket = dial(hostname, Number(port));
        let closed = false;
        function close() {
          if (closed) return;
          closed = true;
          sockets.delete(close);
          try { void Promise.resolve(socket.close()).catch(() => {}); } catch {}
        }
        sockets.add(close);
        await deadline(socket.opened, timeout, close);
        const reader = socket.readable.getReader();
        const writer = socket.writable.getWriter();
        return {
          read: ms => observations.measure(7, () => deadline(reader.read(), ms, close)),
          write: (bytes, ms) => observations.measure(8, () => deadline(writer.write(bytes), ms, close)),
          close,
        };
      });
    },
  };
  const closeSockets = () => {
    for (const close of sockets) close();
  };
  let abortSocketCount = 0;
  const onAbort = () => {
    requests.delete(key);
    abortSocketCount = sockets.size;
    closeSockets();
  };
  signal?.addEventListener('abort', onAbort, { once: true });
  requests.set(key, host);
  try {
    const go = new globalThis.Go();
    let exitCode = 0;
    go.exit = code => {
      exitCode = code;
      for (const timer of go._scheduledTimeouts.values()) clearTimeout(timer);
      go._scheduledTimeouts.clear();
    };
    go.env = { MAPI_KRATOS_REQUEST: key };
    const instance = await observations.measure(12, async () => {
      const image = await memoryImage();
      signal?.throwIfAborted();
      const instance = await WebAssembly.instantiate(module, go.importObject);
      const memory = new Uint8Array(instance.exports.mem.buffer);
      if (image.length > memory.length) throw new Error('Kratos memory image exceeds initial memory');
      memory.set(image);
      return instance;
    });
    await observations.measure(3, async () => {
      await go.run(instance);
      if (exitCode !== 0 || host.failure || !host.response) throw new Error('Kratos Wasm failed');
    });
    return { ...JSON.parse(host.response), faultTriggered: host.faultTriggered === true, abortObserved: host.abortObserved === true, abortSocketCount };
  } finally {
    signal?.removeEventListener('abort', onAbort);
    closeSockets();
    requests.delete(key);
    observations.flush();
  }
}

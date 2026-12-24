import { emitScopedObservation } from './scoped-observation.js';

// The reader recomputes this digest over the actual SQLite fields. This is a
// consistency receipt, not a signature or a substitute for independent custody.
export async function receiptDigest(fields) {
  const bytes = new TextEncoder().encode(JSON.stringify(fields));
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
}

// A bounded, single disposition on the outer channel. Never turn a successful
// insert into evidence until the RPC has acknowledged sync. A late resolution
// cannot upgrade a timeout. The HTTP decision does not await this work.
export function settleWitness(ctx, source, ref, write, close = () => {}, timeoutMs = 1500) {
  let timer, registered = false;
  // A timer callback can be delayed by synchronous work. Check elapsed time
  // when the acknowledgement is processed as well as racing the timer.
  // This is a local diagnostic clock, not an independent provider deadline.
  const sample = () => {
    try { return [performance.now(), Date.now()]; } catch { return [NaN, NaN]; }
  };
  const started = sample();
  const deadline = new Promise(resolve => {
    timer = setTimeout(() => resolve({ status: 'timeout' }), timeoutMs);
  });
  const work = Promise.resolve().then(write).then(digest => {
    if (typeof digest !== 'string' || !/^[0-9a-f]{64}$/.test(digest)) throw Error('bad acknowledgement');
    return { status: 'synced', digest };
  }).catch(() => ({ status: 'failed' }));
  const settled = Promise.race([work, deadline]).then(async result => {
    // Probe progress on a later turn: an equal, backward or invalid clock is
    // not evidence of an on-time acknowledgement. This is a local fail-closed
    // check, not an independent clock or a provider timing guarantee.
    if (result.status === 'synced') await new Promise(resolve => setTimeout(resolve, 2));
    clearTimeout(timer);
    close();
    if (!registered) return;
    const ended = sample();
    if (result.status === 'synced' && (!started.every(Number.isFinite) || !ended.every(Number.isFinite) ||
        ended.some((value, i) => value <= started[i] || value - started[i] >= timeoutMs))) {
      result = { status: 'timeout' };
    }
    emitScopedObservation({ event: 'keto.fixture.settlement', source, ref, ...result });
  });
  try {
    ctx.waitUntil(settled);
    registered = true;
  } catch { close(); }
}

// Local negative controls model a failed or late acknowledgement after the
// insert is visible. No provider failure is inferred from these simulations.
export async function syncWitness(storage, mode, source) {
  await storage.sync();
  if (mode === source + '-sync-reject') throw Error('synthetic sync failure');
  if (mode === source + '-sync-timeout') await new Promise(resolve => setTimeout(resolve, 2500));
}

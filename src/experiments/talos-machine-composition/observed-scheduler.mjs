// Local scheduler with admission-time deadline checks and passive timing.
import { setTimeout as sleep } from 'node:timers/promises';

const reasons = new Set(['response', 'decision', 'membership', 'timeout', 'transport', 'state']);

export class MixedLoadFailure extends Error {
  constructor(reason) {
    super(reasons.has(reason) ? reason : 'unclassified');
  }
}

export function failureReason(error) {
  return error instanceof MixedLoadFailure && reasons.has(error.message) ? error.message : 'unclassified';
}

export function latencySummary(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const percentile = (q) => sorted.length ? Number(sorted[Math.ceil(q * sorted.length) - 1].toFixed(2)) : null;
  return { count: sorted.length, p50Ms: percentile(.5), p95Ms: percentile(.95), p99Ms: percentile(.99) };
}

function skipReason({ now, scheduled, interval, deadline, atCapacity, serialBusy, available }) {
  if (now >= deadline || now - scheduled >= interval) return 'late';
  if (available && !available()) return 'stopped';
  if (serialBusy) return 'serialized';
  if (atCapacity) return 'capacity';
}

// Open-loop arrival schedule. Missed arrivals are skipped and never replayed in a burst.
export async function runMixedLoad({ operations, durationMs, maxOutstanding = 16, signal, observe, clock = { now: () => performance.now(), sleep } }) {
  if (!Number.isSafeInteger(durationMs) || durationMs < 1 || !Number.isSafeInteger(maxOutstanding) || maxOutstanding < 1) {
    throw new Error('invalid scheduler limits');
  }
  const names = Object.keys(operations);
  if (!names.length || names.some((name) => !/^[a-zA-Z][a-zA-Z0-9]*$/.test(name) ||
      !Number.isInteger(operations[name].rate) || operations[name].rate < 1 || typeof operations[name].run !== 'function')) {
    throw new Error('invalid operation configuration');
  }
  const metrics = Object.fromEntries(names.map((name) => [name, {
    offered: 0, attempted: 0, achieved: 0, skipped: 0, errors: 0, retries: 0,
    skips: { late: 0, stopped: 0, serialized: 0, capacity: 0 },
    failures: {}, latencies: [], successful: [],
  }]));
  const start = clock.now();
  const deadline = start + durationMs;
  const next = Object.fromEntries(names.map((name) => [name, 0]));
  const active = new Set();
  const running = new Set();
  let peakOutstanding = 0;
  let stoppedAt;
  const recordStop = () => { stoppedAt = clock.now(); };
  if (signal?.aborted) recordStop();
  signal?.addEventListener('abort', recordStop, { once: true });

  async function wait(until) {
    const remaining = until - clock.now();
    if (remaining <= 0 || signal?.aborted) return;
    try {
      await clock.sleep(remaining, undefined, { signal });
    } catch (error) {
      if (!signal?.aborted) throw error;
    }
  }

  try {
    while (!signal?.aborted) {
      const now = clock.now();
      let earliest = Infinity;
      for (const name of names) {
        const op = operations[name];
        const interval = 1000 / op.rate;
        while (next[name] * interval < durationMs && start + next[name] * interval <= now) {
          const sequence = next[name]++;
          const scheduled = start + sequence * interval;
          const m = metrics[name];
          m.offered++;
          const offered = clock.now();
          const observation = observe ? { operation: name, sequence, scheduledMs: scheduled - start, wakeMs: now - start, offeredMs: offered - start, queueDepth: Math.max(0, Math.floor((offered - scheduled) / interval)), inFlight: active.size } : null;
          // The loop wake can be stale after processing another slot or operation.
          // Evaluate the deadline at actual admission, never backfill expired work.
          const checked = clock.now();
          if (observation) observation.checkedMs = checked - start;
          let skipped = skipReason({
            now: checked, scheduled, interval, deadline,
            atCapacity: active.size >= maxOutstanding,
            serialBusy: op.serial && running.has(name), available: op.available,
          });
          // available() can consume the rest of this slot. Use the same
          // timestamp for the final decision and the recorded admission.
          const started = clock.now();
          if (!skipped && (started >= deadline || started - scheduled >= interval)) skipped = 'late';
          if (observation) observation.decisionMs = started - start;
          if (skipped) {
            m.skipped++;
            m.skips[skipped]++;
            if (observation) { observation.skipped = skipped; observe(observation); }
            continue;
          }
          m.attempted++;
          if (observation) observation.admittedMs = started - start;
          if (op.serial) running.add(name);
          const promise = Promise.resolve()
            .then(() => op.run({ sequence, recordRetry: () => { m.retries++; }, markSent: () => { if (observation) observation.sentMs = clock.now() - start; } }))
            .then(() => {
              m.achieved++;
              m.successful.push(clock.now() - started);
            }, (error) => {
              m.errors++;
              const failure = failureReason(error);
              m.failures[failure] = (m.failures[failure] ?? 0) + 1;
            })
            .finally(() => {
              const completed = clock.now();
              m.latencies.push(completed - started);
              if (observation) { observation.completedMs = completed - start; observation.serviceMs = completed - started; observe(observation); }
              active.delete(promise);
              if (op.serial) running.delete(name);
            });
          active.add(promise);
          peakOutstanding = Math.max(peakOutstanding, active.size);
        }
        if (next[name] * interval < durationMs) earliest = Math.min(earliest, start + next[name] * interval);
      }
      if (earliest === Infinity) break;
      await wait(earliest);
    }

    await Promise.all(active);
    await wait(deadline);
  } finally {
    signal?.removeEventListener('abort', recordStop);
    await Promise.all(active);
  }

  const interrupted = stoppedAt !== undefined && stoppedAt < deadline;
  // Use the planned duration when the offer window completed; subtracting
  // fractional monotonic timestamps can round a full window slightly short.
  const offerWindowMs = interrupted ? Math.max(0, Math.min(durationMs, stoppedAt - start)) : durationMs;
  const elapsedMs = Math.max(0, clock.now() - start);
  const perSecond = (n, windowMs) => windowMs > 0 ? Number((n * 1000 / windowMs).toFixed(3)) : null;
  const result = {};
  for (const name of names) {
    const { latencies, successful, ...counts } = metrics[name];
    const { p50Ms, p95Ms, p99Ms } = latencySummary(latencies);
    result[name] = {
      ...counts, p50Ms, p95Ms, p99Ms,
      successfulLatency: latencySummary(successful),
      offeredPerSecond: perSecond(counts.offered, offerWindowMs),
      achievedPerSecond: perSecond(counts.achieved, offerWindowMs),
      achievedIncludingDrainPerSecond: perSecond(counts.achieved, elapsedMs),
    };
  }
  return { durationMs, offerWindowMs, elapsedMs, interrupted, maxOutstanding, peakOutstanding, operations: result };
}

export function aggregateProfile(adapter) {
  return {
    pointCheck: { rate: 15, run: adapter.pointCheck },
    adminList: { rate: 2, run: adapter.adminList },
    mutation: { rate: 1, serial: true, available: adapter.mutationAvailable, run: adapter.mutation },
    coldControl: { rate: 1, run: adapter.coldControl },
  };
}

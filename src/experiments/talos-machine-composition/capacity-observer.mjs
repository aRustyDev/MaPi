import { setTimeout as sleep } from 'node:timers/promises';

// Read-only observations; retain counts, never snapshot contents or errors.
export function startCapacityObserver(observe, { signal, deadline, intervalMs = 3500 }) {
  const stop = new AbortController();
  const combined = AbortSignal.any([signal, stop.signal]);
  const counts = { attempts: 0, failures: 0 };
  const done = (async () => {
    while (!combined.aborted) {
      try { await sleep(intervalMs, undefined, { signal: combined }); }
      catch (error) { if (combined.aborted) break; throw error; }
      if (combined.aborted || performance.now() >= deadline) break;
      counts.attempts += 2;
      const results = await Promise.allSettled([0, 1].map(observe));
      counts.failures += results.filter(result => result.status === 'rejected').length;
    }
    return counts;
  })();
  return { stop: () => { stop.abort(); return done; } };
}

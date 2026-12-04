import { setTimeout as sleep } from 'node:timers/promises';

// Open-loop arrival schedule: missed arrivals are skipped, never caught up in a burst.
export async function runMixedLoad({ operations, durationMs, maxOutstanding = 16, clock = { now: () => performance.now(), sleep } }) {
  if (!Number.isSafeInteger(durationMs) || durationMs < 1 || !Number.isSafeInteger(maxOutstanding) || maxOutstanding < 1) throw new Error('invalid scheduler limits');
  const names = Object.keys(operations);
  if (!names.length || names.some((name) => !/^[a-zA-Z][a-zA-Z0-9]*$/.test(name) || !Number.isInteger(operations[name].rate) || operations[name].rate < 1 || typeof operations[name].run !== 'function')) throw new Error('invalid operation configuration');
  const metrics = Object.fromEntries(names.map((name) => [name, { offered: 0, achieved: 0, skipped: 0, errors: 0, latencies: [] }]));
  const start = clock.now();
  const next = Object.fromEntries(names.map((name) => [name, 0]));
  const active = new Set();
  const running = new Set();
  let peakOutstanding = 0;
  while (true) {
    const now = clock.now();
    let earliest = Infinity;
    for (const name of names) {
      const op = operations[name];
      const interval = 1000 / op.rate;
      while (next[name] * interval < durationMs && start + next[name] * interval <= now) {
        const scheduled = start + next[name]++ * interval;
        const m = metrics[name];
        m.offered++;
        if (now >= start + durationMs || now - scheduled >= interval || active.size >= maxOutstanding || (op.serial && running.has(name))) { m.skipped++; continue; }
        const started = clock.now();
        running.add(name);
        const promise = Promise.resolve().then(() => op.run()).then(() => { m.achieved++; }, () => { m.errors++; }).finally(() => {
          m.latencies.push(clock.now() - started);
          active.delete(promise);
          running.delete(name);
        });
        active.add(promise);
        peakOutstanding = Math.max(peakOutstanding, active.size);
      }
      if (next[name] * interval < durationMs) earliest = Math.min(earliest, start + next[name] * interval);
    }
    if (earliest === Infinity) break;
    await clock.sleep(Math.max(0, earliest - clock.now()));
  }
  await Promise.all(active);
  const result = {};
  for (const name of names) {
    const { latencies, ...counts } = metrics[name];
    latencies.sort((a, b) => a - b);
    const percentile = (q) => latencies.length ? Number(latencies[Math.ceil(q * latencies.length) - 1].toFixed(2)) : null;
    result[name] = { ...counts, p50Ms: percentile(.5), p95Ms: percentile(.95), p99Ms: percentile(.99) };
  }
  return { durationMs, maxOutstanding, peakOutstanding, operations: result };
}

export function aggregateProfile(adapter) {
  return {
    pointCheck: { rate: 15, run: adapter.pointCheck },
    adminList: { rate: 2, run: adapter.adminList },
    mutation: { rate: 1, serial: true, run: adapter.mutation },
    coldControl: { rate: 1, run: adapter.coldControl },
  };
}

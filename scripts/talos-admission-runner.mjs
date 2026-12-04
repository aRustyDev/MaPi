#!/usr/bin/env node
// The selected fixture owns all target-specific operations and observations.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { performance } from 'node:perf_hooks';

const fail = (message) => { throw new Error(message); };
const isCount = (n) => Number.isSafeInteger(n) && n >= 0;
const percentile = (values, p) => [...values].sort((a, b) => a - b)[Math.max(0, Math.ceil(values.length * p) - 1)];
const required = (object, name) => typeof object?.[name] === 'function' || fail(`Missing fixture operation: ${name}`);

export async function run(fixture, { iterations = 20, concurrency = 2, timeoutMs = 10000 } = {}) {
  if (!Number.isSafeInteger(iterations) || iterations < 1 || iterations > 10000 ||
      !Number.isSafeInteger(concurrency) || concurrency < 1 || concurrency > 32 ||
      !Number.isSafeInteger(timeoutMs) || timeoutMs < 100 || timeoutMs > 120000) fail('Invalid run bounds');
  if (!fixture || typeof fixture.target !== 'string' || !fixture.target ||
      typeof fixture.revision !== 'string' || !/^[a-f0-9]{7,64}$/i.test(fixture.revision) ||
      !/^[A-Za-z0-9_.-]{1,80}$/.test(fixture.target) ||
      !Array.isArray(fixture.cases) || !fixture.cases.length || fixture.cases.length > 100) fail('Invalid target, revision, or cases');
  for (const name of ['preflight', 'check', 'hold', 'revoke', 'release', 'probe', 'cleanup']) required(fixture, name);
  for (const entry of fixture.cases) {
    if (!entry || typeof entry.name !== 'string' || !/^[A-Za-z0-9_.-]{1,80}$/.test(entry.name) || !['allow', 'deny', 'unavailable'].includes(entry.expect)) fail('Invalid case');
  }
  const call = async (name, ...args) => {
    const controller = new AbortController();
    let timer;
    try {
      return await Promise.race([
        Promise.resolve().then(() => fixture[name](...args, controller.signal)),
        new Promise((_, reject) => { timer = setTimeout(() => { controller.abort(); reject(new Error('Operation timed out')); }, timeoutMs); }),
      ]);
    } finally { clearTimeout(timer); }
  };
  const denied = (result) => result && result.decision === 'deny' && result.dispatches === 0 && result.mutations === 0 && result.successAudits === 0;
  await call('preflight');
  const cases = [];
  for (const entry of fixture.cases) {
    const result = await call('check', entry);
    if (!result || result.decision !== entry.expect || !isCount(result.dispatches) || !isCount(result.mutations) || !isCount(result.successAudits)) fail(`Case failed: ${entry.name}`);
    if (entry.expect === 'allow' && result.dispatches < 1) fail(`Allowed case did not dispatch: ${entry.name}`);
    if (entry.expect !== 'allow' && (result.dispatches || result.mutations || result.successAudits)) fail(`Denied case changed state: ${entry.name}`);
    cases.push({ name: entry.name, decision: result.decision, dispatches: result.dispatches, mutations: result.mutations, successAudits: result.successAudits });
  }
  let held;
  try {
    held = await call('hold');
    if (!held) fail('Hold was not established');
    const receipt = await call('revoke', held);
    if (!receipt) fail('Revoke was not acknowledged');
    // The first post-acknowledgment request must finish while the old request is held.
    const times = [];
    const start = performance.now();
    let before = performance.now();
    const first = await call('probe', receipt);
    times.push(performance.now() - before);
    if (!denied(first)) fail('First post-revoke probe was not denied');
    const released = await call('release', held, receipt);
    if (!denied(released)) fail('Held request was not denied without side effects');
    let next = 1, failures = 0;
    await Promise.all(Array.from({ length: Math.min(concurrency, iterations - 1) }, async () => {
      while (next < iterations) {
        next++;
        before = performance.now();
        const started = before;
        try { if (!denied(await call('probe', receipt))) failures++; } catch { failures++; }
        times.push(performance.now() - started);
      }
    }));
    const elapsedMs = performance.now() - start;
    if (failures) fail(`Post-revoke probes failed: ${failures}/${iterations}`);
    return { target: fixture.target, revision: fixture.revision, cases, held: 'denied', probes: iterations, concurrency, elapsedMs, requestsPerSecond: iterations * 1000 / elapsedMs, p95Ms: percentile(times, 0.95), p99Ms: percentile(times, 0.99) };
  } finally {
    // cleanup must be idempotent and handle a hold whose acquisition timed out.
    await call('cleanup', held);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const [fixturePath, iterations, concurrency, timeoutMs] = process.argv.slice(2);
    if (!fixturePath) fail('Usage: node scripts/talos-admission-runner.mjs FIXTURE_MODULE [ITERATIONS] [CONCURRENCY] [TIMEOUT_MS]');
    const fixture = (await import(pathToFileURL(resolve(fixturePath)).href)).default;
    const result = await run(fixture, { iterations: iterations === undefined ? 20 : Number(iterations), concurrency: concurrency === undefined ? 2 : Number(concurrency), timeoutMs: timeoutMs === undefined ? 10000 : Number(timeoutMs) });
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    // Never print fixture errors: they may contain credentials or request bodies.
    console.error('Admission run failed. Check the fixture and its private diagnostics.');
    process.exitCode = 1;
  }
}

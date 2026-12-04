#!/usr/bin/env node
// The selected fixture owns all target-specific operations and observations.
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { performance } from 'node:perf_hooks';

const fail = (message) => { throw new Error(message); };
const isCount = (n) => Number.isSafeInteger(n) && n >= 0;
const percentile = (values, p) => [...values].sort((a, b) => a - b)[Math.max(0, Math.ceil(values.length * p) - 1)];
const required = (object, name) => typeof object?.[name] === 'function' || fail(`Missing fixture operation: ${name}`);

export async function run(fixture, { iterations = 20, concurrency = 2 } = {}) {
  if (!Number.isSafeInteger(iterations) || iterations < 1 || iterations > 10000 ||
      !Number.isSafeInteger(concurrency) || concurrency < 1 || concurrency > 32) fail('Invalid iteration or concurrency bound');
  if (!fixture || typeof fixture.target !== 'string' || !fixture.target ||
      typeof fixture.revision !== 'string' || !/^[a-f0-9]{7,64}$/i.test(fixture.revision) ||
      !/^[A-Za-z0-9_.-]{1,80}$/.test(fixture.target) ||
      !Array.isArray(fixture.cases) || !fixture.cases.length) fail('Missing target, revision, or cases');
  for (const name of ['check', 'hold', 'revoke', 'release', 'probe']) required(fixture, name);
  for (const entry of fixture.cases) {
    if (!entry || typeof entry.name !== 'string' || !/^[A-Za-z0-9_.-]{1,80}$/.test(entry.name) || !['allow', 'deny', 'unavailable'].includes(entry.expect)) fail('Invalid case');
  }
  // Fixture preflight must only validate inputs, and must not send traffic.
  required(fixture, 'preflight');
  await fixture.preflight();
  const cases = [];
  for (const entry of fixture.cases) {
    const result = await fixture.check(entry);
    if (!result || result.decision !== entry.expect || !isCount(result.dispatches) || !isCount(result.mutations) || !isCount(result.successAudits)) fail(`Case failed: ${entry.name}`);
    if (entry.expect !== 'allow' && (result.dispatches || result.mutations || result.successAudits)) fail(`Denied case changed state: ${entry.name}`);
    cases.push({ name: entry.name, decision: result.decision, dispatches: result.dispatches, mutations: result.mutations, successAudits: result.successAudits });
  }
  const held = await fixture.hold();
  if (!held) fail('Hold was not established');
  const receipt = await fixture.revoke(held);
  if (!receipt) fail('Revoke was not acknowledged');
  const released = await fixture.release(held, receipt);
  if (!released || released.decision !== 'deny' || released.dispatches !== 0 || released.mutations !== 0 || released.successAudits !== 0) fail('Held request was not denied without side effects');
  let next = 0, failures = 0;
  const times = [];
  const start = performance.now();
  await Promise.all(Array.from({ length: Math.min(concurrency, iterations) }, async () => {
    while (next < iterations) {
      next++;
      const before = performance.now();
      try {
        const result = await fixture.probe(receipt);
        if (!result || result.decision !== 'deny' || result.dispatches !== 0 || result.mutations !== 0 || result.successAudits !== 0) failures++;
      } catch { failures++; }
      times.push(performance.now() - before);
    }
  }));
  const elapsedMs = performance.now() - start;
  if (failures) fail(`Post-revoke probes failed: ${failures}/${iterations}`);
  return { target: fixture.target, revision: fixture.revision, cases, held: 'denied', probes: iterations, concurrency, elapsedMs, requestsPerSecond: iterations * 1000 / elapsedMs, p95Ms: percentile(times, 0.95), p99Ms: percentile(times, 0.99) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const [fixturePath, iterations, concurrency] = process.argv.slice(2);
    if (!fixturePath) fail('Usage: node scripts/talos-admission-runner.mjs FIXTURE_MODULE [ITERATIONS] [CONCURRENCY]');
    const fixture = (await import(pathToFileURL(resolve(fixturePath)).href)).default;
    const result = await run(fixture, { iterations: iterations === undefined ? 20 : Number(iterations), concurrency: concurrency === undefined ? 2 : Number(concurrency) });
    console.log(JSON.stringify(result, null, 2));
  } catch (error) {
    // Never print fixture errors: they may contain credentials or request bodies.
    console.error('Admission run failed. Check the fixture and its private diagnostics.');
    process.exitCode = 1;
  }
}

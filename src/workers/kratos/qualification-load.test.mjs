import test from 'node:test';
import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import { setTimeout as delay } from 'node:timers/promises';
import { qualify, browserRuns } from './qualification-load.mjs';

const sample = { identities: 4, seconds: 1, browsers: 4 };
const argon = { algorithm: 'argon2id', version: 19, memoryKiB: 128 * 1024, iterations: 2, parallelism: 1, saltBytes: 16, keyBytes: 32 };
const uuid = (index) => `00000000-0000-0000-0000-00000000000${index}`;
const pin = () => ({
  account: 'a'.repeat(32),
  configuration: 'a'.repeat(64),
  revision: 'a'.repeat(40), browserAsset: 'd'.repeat(64), kratos: '9d7085948039ffb8960160d4979f71527b5cf4d5',
  projects: ['b', 'c'].map(letter => ({ binding: letter.repeat(64), database: letter.repeat(64), hyperdrive: letter.repeat(64), schema: 'a'.repeat(64), migrationHead: '20260114175904000000', migrations: 338 })),
  workers: ['engine', 'ingress', 'verifier', 'operator'].map((role, index) => ({
    role, name: `pilot-${role}`, version: uuid(index), deployment: uuid(index + 4), traffic: 100, uploadBytes: 123456, startupMs: 376,
  })),
});
function fixture() {
  const state = { cleanups: 0, prepares: 0, observations: 0, browserPeaks: [0, 0] };
  const open = [0, 0];
  return {
    state, pin: pin(),
    async observe() { state.observations++; return this.pin; },
    async prepare({ identitiesPerProject }) { state.prepares++; return { counts: [identitiesPerProject, identitiesPerProject], isolationVerified: true, stockArgon2: argon, observedArgon2: argon }; },
    async warm() { return { bothReady: true }; },
    async session() { return { status: 'active', internal: 'private-material' }; },
    async password() { const signInStartedAtMs=performance.now();await delay(2);return { status:'authenticated',warm:true,cleanupComplete:true,signInStartedAtMs,signInMs:performance.now()-signInStartedAtMs }; },
    async browser({ project }) {
      state.browserPeaks[project] = Math.max(state.browserPeaks[project], ++open[project]);
      const signInStartedAtMs=performance.now();await delay(12);const signInMs=performance.now()-signInStartedAtMs;
      open[project]--;
      return { status:'authenticated',warm:true,cleanupComplete:true,signInStartedAtMs,signInMs };
    },
    async management() { await delay(1); return { status: 'ok' }; },
    async metrics({ window, deployment }) {
      const { startedAt, sustainedFinishedAt, finishedAt } = window;
      assert.ok(startedAt < sustainedFinishedAt && sustainedFinishedAt <= finishedAt);
      return { window, versions: deployment.workers.map(worker => worker.version), requestSamples: 45,
        cpuLimit: 0, memoryLimit: 0, overload: 0, pendingVerificationPeak: 2, databaseFailures: 0, memoryPeakBytes: 12_000, cpuP95Ms: 32,
        hyperdrive: { startedAt, finishedAt, lanes: deployment.projects.map(project => ({
          configuration: project.hyperdrive, queries: 34, errors: 0, cacheHits: 0, successfulQuerySamples: 34,
          averageQueryMs: 3.2, averageOriginConnectMs: 9, poolLocations: 1, openConnections: 2,
          maxPoolSize: 5, waitingClients: 0,
        })) },
        timingSamples: { ingress: 10, wasm: 20, verifier: 30, pool: 40, sql: 50, sessionFence: 60 },
        timings: { ingress: 10, wasm: 20, verifier: 30, pool: 40, sql: 50, sessionFence: 60 } };
    },
    async originUnavailable() { return { session: 'unavailable', password: 'unavailable', sessionIssued: false, neighborActive: true, restored: true }; },
    async characterize() { return { coldSamples: 2, coldP95Ms: 3200, saturatedClosed: true, poolDisposed: true }; },
    async cleanup() { state.cleanups++; return { verified: true }; },
  };
}

const reviewed = { deployment: pin(), stockArgon2: argon };
const runShort = target => qualify(target, reviewed, { profile: sample });

test('short preflight overlaps fast sign-ins with bounded management calls', async () => {
  const active = [0, 0], peaks = [0, 0];
  const runtime = { signal: new AbortController().signal, async call(action, { project }) {
    if (action === 'management') {
      peaks[project] = Math.max(peaks[project], ++active[project]);
      await delay(2);
      active[project]--;
      return { status: 'ok' };
    }
    const signInStartedAtMs = performance.now();
    await delay(120);
    return { status: 'authenticated', warm: true, cleanupComplete: true, signInStartedAtMs, signInMs: performance.now() - signInStartedAtMs };
  } };
  const batches = await browserRuns(runtime, { seconds: 45, browsers: 8 }, true);
  assert.deepEqual(peaks, [1, 1]);
  assert.ok(batches.every(batch => batch.completed === 8 && batch.overlap === 8 && batch.errors === 0));
});

test('management errors fail the batch and sustained cadence stays at one second', async () => {
  const calls = [0, 0];
  const runtime = { signal: new AbortController().signal, async call(action, { project }) {
    if (action === 'management') { calls[project]++; return { status: 'unavailable' }; }
    const signInStartedAtMs = performance.now();
    await delay(120);
    return { status: 'authenticated', warm: true, cleanupComplete: true, signInStartedAtMs, signInMs: performance.now() - signInStartedAtMs };
  } };
  const batches = await browserRuns(runtime, { seconds: 1800, browsers: 4 }, true);
  assert.deepEqual(calls, [1, 1]);
  assert.ok(batches.every(batch => batch.errors === 1 && batch.overlap === 0));
});

test('runs independent load lanes and both browser modes without qualifying a short fixture', async () => {
  const target = fixture();
  const result = await runShort(target);
  assert.deepEqual(result.sustained.map(({ action, project, scheduled, completed }) => [action, project, scheduled, completed]), [
    ['session', 0, 20, 20], ['password', 0, 2, 2], ['session', 1, 1, 1],
  ]);
  assert.deepEqual(target.state.browserPeaks, [4, 4]);
  assert.ok(result.browser.filter(batch => batch.management).every(batch => batch.overlap === 4));
  assert.ok(Object.values(result.gates).every(Boolean));
  assert.equal(result.qualified, false);
  assert.equal(result.gatesPassed, false);
  assert.equal(target.state.observations, 2);
  assert.equal(target.state.cleanups, 1);
  assert.ok(!JSON.stringify(result).includes('private-material'));
});

test('rejects the unpinned target before provisioning', async () => {
  const target = fixture();
  target.observe = async () => ({ ...target.pin, configuration: 'd'.repeat(64) });
  await assert.rejects(runShort(target), /Deployment pin mismatch before provisioning/);
  assert.equal(target.state.prepares, 0);
});

test('keeps partial scheduled evidence when measurements are missing and runs cleanup', async () => {
  const target = fixture();
  target.metrics = async () => ({ cpuLimit: 0 });
  const result = await runShort(target);
  assert.equal(result.failedPhase, 'diagnostics');
  assert.equal(result.sustained[0].scheduled, 20);
  assert.equal(result.outagePassed, true);
  assert.equal(result.qualified, false);
  assert.equal(result.cleanup, true);
});

test('rejects missing measurements for either Hyperdrive lane', async () => {
  const target = fixture();
  const measured = target.metrics.bind(target);
  target.metrics = async input => {
    const result = await measured(input);
    delete result.hyperdrive.lanes[1];
    return result;
  };
  const result = await runShort(target);
  assert.equal(result.failedPhase, 'diagnostics');
  assert.equal(result.cleanup, true);
});

test('rejects analytics measured for a different lane order', async () => {
  const target = fixture();
  const measured = target.metrics.bind(target);
  target.metrics = async input => {
    const result = await measured(input);
    result.hyperdrive.lanes.reverse();
    return result;
  };
  const result = await runShort(target);
  assert.equal(result.failedPhase, 'diagnostics');
  assert.equal(result.cleanup, true);
});

test('records an observed Hyperdrive cache hit as a failed gate', async () => {
  const target = fixture();
  const measured = target.metrics.bind(target);
  target.metrics = async input => {
    const result = await measured(input);
    result.hyperdrive.lanes[0].cacheHits = 1;
    return result;
  };
  const result = await runShort(target);
  assert.equal(result.gates.cache, false);
  assert.equal(result.diagnostics.hyperdrive[0].cacheHits, 1);
});

test('cleans up a synthetic project when the Argon2 stock control differs', async () => {
  const target = fixture();
  target.prepare = async () => ({ counts: [4, 4], isolationVerified: true, stockArgon2: argon, observedArgon2: { ...argon, iterations: 1 } });
  const result = await runShort(target);
  assert.equal(result.failedPhase, 'argon2');
  assert.equal(result.qualified, false);
  assert.equal(target.state.cleanups, 1);
});

test('waits for an interrupted provisioning operation to finish before cleanup', async () => {
  const target = fixture();
  const stop = new AbortController();
  let pending = false;
  target.prepare = async () => {
    pending = true;
    stop.abort();
    await delay(25);
    pending = false;
    return {};
  };
  target.cleanup = async () => {
    assert.equal(pending, false);
    return { verified: true };
  };
  const result = await qualify(target, reviewed, { profile: sample, signal: stop.signal });
  assert.equal(result.failedPhase, 'provisioning');
  assert.equal(result.cleanup, true);
  assert.equal(result.quiesced, true);
});

test('uses the login interval instead of delayed context setup and cleanup', async () => {
  const target=fixture();
  const journey=async()=>{await delay(40);const signInStartedAtMs=performance.now();await delay(10);const signInMs=performance.now()-signInStartedAtMs;await delay(100);return {status:'authenticated',warm:true,cleanupComplete:true,signInStartedAtMs,signInMs};};
  target.password=journey;target.browser=journey;
  const result=await runShort(target);
  assert.ok(result.sustained[1].p95Ms<100);
  assert.ok(result.browser.every(batch=>batch.p95Ms<100));
  // Management occurs before navigation, during context setup; it must not be
  // counted as overlapping the measured sign-in merely because cleanup is slow.
  assert.ok(result.browser.filter(batch=>batch.management).every(batch=>batch.overlap===0));
  assert.equal(result.gates.browser,false);
  assert.deepEqual(result.measurement,{signIn:'navigation-to-active-session',temporarySessionCleanup:'awaited-before-callback-return'});
});

test('fails closed for missing, negative, future, or unclean sign-in measurements', async () => {
  for (const malformed of [()=>({signInMs:undefined}),()=>({signInMs:-1}),()=>({signInMs:NaN}),()=>({signInStartedAtMs:performance.now()+60000,signInMs:0}),()=>({signInMs:100000}),()=>({cleanupComplete:false})]) {
    const target=fixture();
    target.password=async()=>({status:'authenticated',warm:true,cleanupComplete:true,signInStartedAtMs:performance.now(),signInMs:0,...malformed()});
    const result=await runShort(target);
    assert.ok(result.sustained[1].errors>0);
    assert.equal(result.gates.sustained,false);
  }
});

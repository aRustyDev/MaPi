import { performance } from 'node:perf_hooks';
import { open, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const pilot = Object.freeze({ identities: 10_000, seconds: 1800, browsers: 20 });
const roles = ['engine', 'ingress', 'verifier', 'operator'];
const optionalRoles = ['browser', 'scope', 'owner', 'courier', 'authority'];
const stages = ['ingress', 'wasm', 'verifier', 'pool', 'sql', 'sessionFence'];
const methods = ['observe', 'prepare', 'warm', 'session', 'password', 'browser', 'management', 'metrics', 'originUnavailable', 'characterize', 'cleanup'];
const hash = /^[a-f0-9]{64}$/;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const sizeLimit = 55 * 1024 * 1024;
const startupLimit = 750;
const signInLimit = 3500;

const fail = message => { throw new Error(message); };
const count = (value, min = 0, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value) && value >= min && value <= max;
const ms = value => Number.isFinite(value) && value >= 0;
const p95 = values => values.length ? [...values].sort((a, b) => a - b)[Math.ceil(values.length * 0.95) - 1] : null;
const pause = delay => new Promise(done => setTimeout(done, delay));

// Project digests are kept separate from deployment IDs, fixture URLs and credentials.
function deployment(record) {
  if (!record || !/^[0-9a-f]{32}$/.test(record.account ?? '') || !hash.test(record.configuration ?? '') ||
      !/^[0-9a-f]{40}$/.test(record.revision ?? '') || !hash.test(record.browserAsset ?? '') ||
      record.kratos !== '9d7085948039ffb8960160d4979f71527b5cf4d5' ||
      !Array.isArray(record.projects) || record.projects.length !== 2 ||
      !Array.isArray(record.workers) || record.workers.length < roles.length) fail('Invalid deployment observation');
  const projects = Array.from(record.projects, project => {
    if (!hash.test(project?.binding ?? '') || !hash.test(project.database ?? '') || !hash.test(project.hyperdrive ?? '') ||
        !hash.test(project.schema ?? '') || !/^\d{20}$/.test(project.migrationHead ?? '') ||
        !count(project.migrations, 1)) fail('Invalid project observation');
    return { binding: project.binding, database: project.database, hyperdrive: project.hyperdrive, schema: project.schema, migrationHead: project.migrationHead, migrations: project.migrations };
  });
  if (['binding', 'database', 'hyperdrive'].some(key => projects[0][key] === projects[1][key])) fail('Two independent projects required');
  const workers = Array.from(record.workers, worker => {
    if ((!roles.includes(worker?.role) && !optionalRoles.includes(worker?.role)) || !/^[a-z][a-z0-9-]{0,62}$/.test(worker.name ?? '') ||
        !uuid.test(worker.version ?? '') || !uuid.test(worker.deployment ?? '') || worker.traffic !== 100 ||
        !count(worker.uploadBytes, 1) || !ms(worker.startupMs)) fail('Invalid Worker observation');
    return { role: worker.role, name: worker.name, version: worker.version, deployment: worker.deployment, traffic: worker.traffic, uploadBytes: worker.uploadBytes, startupMs: worker.startupMs };
  }).sort((left, right) => left.name.localeCompare(right.name));
  if (new Set(workers.map(worker => worker.name)).size !== workers.length ||
      roles.some(role => !workers.some(worker => worker.role === role))) fail('Incomplete Worker observation');
  return { account: record.account, configuration: record.configuration, revision: record.revision, browserAsset: record.browserAsset, kratos: record.kratos, projects, workers };
}

function dispatcher(fixture, parent) {
  const controller = new AbortController();
  const signal = parent ? AbortSignal.any([parent, controller.signal]) : controller.signal;
  const running = new Set();
  async function call(action, input, timeout = 15_000) {
    const deadline = new AbortController();
    const operationSignal = action === 'cleanup' ? deadline.signal : AbortSignal.any([signal, deadline.signal]);
    operationSignal.throwIfAborted();
    const started = Promise.resolve().then(() => fixture[action](input, operationSignal));
    running.add(started);
    const settled = () => running.delete(started);
    started.then(settled, settled);
    const expired = () => deadline.abort();
    const timer = setTimeout(expired, timeout);
    let onAbort;
    try {
      return await Promise.race([started, new Promise((_, reject) => {
        onAbort = () => reject(new Error('Fixture operation interrupted'));
        operationSignal.addEventListener('abort', onAbort, { once: true });
      })]);
    } finally {
      clearTimeout(timer);
      operationSignal.removeEventListener('abort', onAbort);
      if (deadline.signal.aborted && action !== 'cleanup') controller.abort();
    }
  }
  async function quiesced(timeout = 5000) {
    let timer;
    try {
      return await Promise.race([Promise.allSettled([...running]).then(() => true),
        new Promise(done => { timer = setTimeout(() => done(false), timeout); })]);
    } finally { clearTimeout(timer); }
  }
  return { call, signal, quiesced };
}

// The fixture and runner share Node's monotonic performance clock. A login
// interval excludes context queueing and awaited cleanup; it must fit entirely
// within the callback's measured wall time.
function signInInterval(result, callbackStart, callbackEnd) {
  if (result?.status !== 'authenticated' || result.warm !== true || result.cleanupComplete !== true ||
      !ms(result.signInStartedAtMs) || !ms(result.signInMs) || result.signInStartedAtMs < callbackStart ||
      result.signInStartedAtMs + result.signInMs > callbackEnd) return null;
  return {start:result.signInStartedAtMs, end:result.signInStartedAtMs + result.signInMs, duration:result.signInMs};
}

async function arrivals(runtime, deadline, { rate, seconds, parallel, action, project, identities }) {
  const samples = [];
  const active = new Set();
  let missed = 0;
  let errors = 0;
  let peak = 0;
  const interval = 1000 / rate;
  for (let sequence = 0; sequence < rate * seconds; sequence++) {
    if (runtime.signal.aborted) { missed += rate * seconds - sequence; break; }
    const due = deadline + sequence * interval;
    const wait = due - performance.now();
    if (wait > 0) await pause(wait);
    // Preserve the scheduled arrivals and record lateness without catch-up bursts.
    if (performance.now() - due >= interval || active.size >= parallel) { missed++; continue; }
    const started = performance.now();
    const task = runtime.call(action, { project, sequence, identity: sequence % identities }).then(result => {
      const end = performance.now();
      if (action === 'session') { if (result?.status === 'active') samples.push(end - started); else errors++; }
      else { const interval=signInInterval(result,started,end); if(interval) samples.push(interval.duration); else errors++; }
    }, () => { errors++; });
    active.add(task);
    peak = Math.max(peak, active.size);
    task.finally(() => active.delete(task));
  }
  await Promise.all(active);
  return { action, project, rate, scheduled: rate * seconds, completed: samples.length, missed, errors, peak, p95Ms: p95(samples) };
}

export async function browserRuns(runtime, profile, management) {
  return Promise.all([0, 1].map(async project => {
    let cursor = 0;
    let errors = 0;
    let closed = false;
    const samples = [];
    const journeys = [];
    const operatorCalls = [];
    const operator = management ? (async () => {
      do {
        const began = performance.now();
        try {
          const result = await runtime.call('management', { project });
          if (result?.status === 'ok') operatorCalls.push({ start: began, end: performance.now() });
          else errors++;
        } catch { errors++; }
        // The short preflight must observe management during every sign-in.
        // Keep the sustained qualification's original one-second cadence.
        const cadenceMs = profile.seconds === 45 ? 50 : 1000;
        if (!closed) await pause(Math.max(0, cadenceMs - (performance.now() - began)));
      } while (!closed && !runtime.signal.aborted);
    })() : null;
    try {
      await Promise.all(Array.from({ length: 4 }, async () => {
        while (cursor < profile.browsers && !runtime.signal.aborted) {
          const identity = cursor++;
          const start = performance.now();
          try {
            const result = await runtime.call('browser', { project, identity, management });
            const interval=signInInterval(result,start,performance.now());
            if (!interval) errors++;
            else { journeys.push(interval); samples.push(interval.duration); }
          } catch { errors++; }
        }
      }));
    } finally {
      closed = true;
      await operator;
    }
    const overlap = journeys.filter(journey => operatorCalls.some(operator => operator.start < journey.end && operator.end > journey.start)).length;
    return { project, management, completed: samples.length, overlap, managementCompleted: operatorCalls.length, errors, p95Ms: p95(samples) };
  }));
}

function hyperdriveDiagnostics(record, window, target) {
  const counts = ['queries', 'errors', 'cacheHits', 'successfulQuerySamples', 'poolLocations', 'openConnections', 'maxPoolSize', 'waitingClients'];
  const latencies = ['averageQueryMs', 'averageOriginConnectMs'];
  if (record?.startedAt !== window.startedAt || record?.finishedAt !== window.finishedAt ||
      !Array.isArray(record.lanes) || record.lanes.length !== 2) fail('Missing measured Hyperdrive diagnostics');
  return Array.from(record.lanes, (lane, index) => {
    if (lane?.configuration !== target.projects[index].hyperdrive || counts.some(key => !count(lane[key])) ||
        latencies.some(key => !ms(lane[key])) || !lane.queries || !lane.successfulQuerySamples ||
        !lane.poolLocations || !lane.maxPoolSize || lane.errors > lane.queries || lane.cacheHits > lane.queries) fail('Missing measured Hyperdrive diagnostics');
    return {
      configuration: lane.configuration,
      ...Object.fromEntries([...counts, ...latencies].map(key => [key, lane[key]])),
    };
  });
}

function diagnostics(record, window, target) {
  const metrics = ['cpuLimit', 'memoryLimit', 'overload', 'pendingVerificationPeak', 'databaseFailures', 'memoryPeakBytes'];
  if (!record || !ms(record.cpuP95Ms) || !count(record.requestSamples, 1) || !count(record.memoryPeakBytes, 1) ||
      !isDeepStrictEqual(record.window, window) ||
      !isDeepStrictEqual(record.versions, target.workers.map(worker => worker.version)) || metrics.some(key => !count(record[key])) ||
      stages.some(stage => !ms(record.timings?.[stage]) || !count(record.timingSamples?.[stage], 1))) fail('Missing measured diagnostics');
  return {
    cpuP95Ms: record.cpuP95Ms,
    requestSamples: record.requestSamples,
    hyperdrive: hyperdriveDiagnostics(record.hyperdrive, window, target),
    ...Object.fromEntries(metrics.map(key => [key, record[key]])),
    timings: Object.fromEntries(stages.map(stage => [stage, record.timings[stage]])),
    timingSamples: Object.fromEntries(stages.map(stage => [stage, record.timingSamples[stage]])),
  };
}

function argon(record) {
  const parts = ['version', 'memoryKiB', 'iterations', 'parallelism', 'saltBytes', 'keyBytes'];
  if (record?.algorithm !== 'argon2id' || parts.some(key => !count(record[key], 1))) fail('Invalid Argon2 observation');
  return { algorithm: 'argon2id', ...Object.fromEntries(parts.map(key => [key, record[key]])) };
}

const latencyPassed = value => value !== null && value <= signInLimit;

export async function qualify(fixture, reviewed, { profile = pilot, signal } = {}) {
  if (!count(profile.identities, 4, pilot.identities) || !count(profile.seconds, 1, pilot.seconds) ||
      !count(profile.browsers, 4, Math.min(profile.identities, pilot.browsers)) ||
      methods.some(method => typeof fixture?.[method] !== 'function')) fail('Invalid qualified fixture');
  const runtime = dispatcher(fixture, signal);
  const intended = deployment(reviewed?.deployment);
  const stock = argon(reviewed?.stockArgon2);
  const start = deployment(await runtime.call('observe', undefined, 60_000));
  if (!isDeepStrictEqual(start, intended)) fail('Deployment pin mismatch before provisioning');
  const result = { deployment: start, workload: { identities: profile.identities, seconds: profile.seconds, browsers: profile.browsers }, measurement: { signIn:'navigation-to-active-session', temporarySessionCleanup:'awaited-before-callback-return' }, qualified: false };
  let phase = 'provisioning';
  try {
    const prepared = await runtime.call('prepare', { identitiesPerProject: profile.identities }, 1_800_000);
    if (prepared?.counts?.[0] !== profile.identities || prepared.counts[1] !== profile.identities ||
        prepared.counts.length !== 2 || prepared.isolationVerified !== true) fail('Synthetic inventory or isolation not verified');
    phase = 'argon2';
    const observed = argon(prepared.observedArgon2);
    if (!isDeepStrictEqual(stock, observed)) fail('Argon2 differs from the stock control');
    result.argon2 = observed;
    phase = 'warmup';
    if ((await runtime.call('warm', undefined, 60_000))?.bothReady !== true) fail('Project warm-up failed');
    phase = 'load';
    const startedAt = new Date().toISOString();
    const firstArrival = performance.now() + 50;
    const load = { seconds: profile.seconds, identities: profile.identities };
    result.sustained = await Promise.all([
      arrivals(runtime, firstArrival, { ...load, rate: 20, parallel: 128, action: 'session', project: 0 }),
      arrivals(runtime, firstArrival + 25, { ...load, rate: 2, parallel: 16, action: 'password', project: 0 }),
      arrivals(runtime, firstArrival + 25, { ...load, rate: 1, parallel: 16, action: 'session', project: 1 }),
    ]);
    runtime.signal.throwIfAborted();
    await pause(Math.max(0, firstArrival + profile.seconds * 1000 - performance.now()));
    const sustainedFinishedAt = new Date().toISOString();
    phase = 'browser batches';
    result.browser = [...await browserRuns(runtime, profile, false), ...await browserRuns(runtime, profile, true)];
    const finishedAt = new Date().toISOString();
    result.window = { startedAt, sustainedFinishedAt, finishedAt };
    phase = 'origin outage';
    const outage = await runtime.call('originUnavailable', undefined, 120_000);
    result.outagePassed = outage?.session === 'unavailable' && outage?.password === 'unavailable' &&
      outage?.sessionIssued === false && outage?.neighborActive === true && outage?.restored === true;
    phase = 'diagnostics';
    result.diagnostics = diagnostics(await runtime.call('metrics', { window: result.window, deployment: start }, 120_000), result.window, start);
    phase = 'runtime characterization';
    const runtimeSamples = await runtime.call('characterize', undefined, 120_000);
    const coldP95 = runtimeSamples?.coldP95Ms;
    if (!count(runtimeSamples?.coldSamples, 2) || !ms(coldP95)) fail('Cold observations missing');
    result.characterization = { coldSamples: runtimeSamples.coldSamples, coldP95Ms: coldP95,
      saturatedClosed: runtimeSamples.saturatedClosed === true, poolDisposed: runtimeSamples.poolDisposed === true };
    phase = 'deployment';
    result.pinUnchanged = isDeepStrictEqual(start, deployment(await runtime.call('observe', undefined, 60_000)));
    result.gates = {
      upload: start.workers.every(worker => worker.uploadBytes <= sizeLimit),
      startup: start.workers.every(worker => worker.startupMs <= startupLimit),
      sustained: result.sustained.every(run => run.completed === run.scheduled && run.errors === 0 && run.missed === 0),
      warmSignIn: latencyPassed(result.sustained[1].p95Ms) && result.browser.every(run => latencyPassed(run.p95Ms)),
      browser: result.browser.every(run => run.completed === profile.browsers && run.errors === 0 && (!run.management || run.overlap === profile.browsers)),
      runtime: ['cpuLimit', 'memoryLimit', 'overload'].every(key => result.diagnostics[key] === 0),
      cache: result.diagnostics.hyperdrive.every(lane => lane.cacheHits === 0),
      characterization: result.characterization.saturatedClosed && result.characterization.poolDisposed,
      origin: result.outagePassed,
      deployment: result.pinUnchanged,
    };
  } catch {
    result.failedPhase = phase;
  } finally {
    result.quiesced = await runtime.quiesced();
    result.cleanup = false;
    if (result.quiesced) {
      try { result.cleanup = (await runtime.call('cleanup', undefined, 1_800_000))?.verified === true; }
      catch { result.cleanup = false; }
    }
  }
  // This result is candidate evidence. Milestone qualification also requires
  // independent review of the deployed routing, telemetry and upstream behavior.
  result.gatesPassed = isDeepStrictEqual(result.workload, pilot) && result.cleanup && !runtime.signal.aborted &&
    result.gates !== undefined && Object.values(result.gates).every(Boolean);
  return result;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    if (process.argv.length !== 5) fail('Supply the private fixture module, reviewed pin and new evidence file');
    const [fixturePath, pinPath, evidencePath] = process.argv.slice(2);
    const evidence = await open(evidencePath, 'wx', 0o600);
    const controller = new AbortController();
    const stop = () => controller.abort();
    process.once('SIGINT', stop);
    process.once('SIGTERM', stop);
    try {
      const reviewed = JSON.parse(await readFile(pinPath, 'utf8'));
      const fixture = (await import(pathToFileURL(resolve(fixturePath)).href)).default;
      const result = await qualify(fixture, reviewed, { signal: controller.signal });
      await evidence.writeFile(JSON.stringify(result, null, 2) + '\n');
      if (!result.gatesPassed) process.exitCode = 1;
    } finally {
      process.removeListener('SIGINT', stop);
      process.removeListener('SIGTERM', stop);
      await evidence.close();
    }
  } catch {
    console.error('Kratos qualification stopped; inspect the private fixture without sharing credentials or session material');
    process.exitCode = 1;
  }
}

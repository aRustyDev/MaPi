import { monitorEventLoopDelay } from 'node:perf_hooks';
import { spawn, execFileSync } from 'node:child_process';
import { createHash, generateKeyPairSync, randomBytes, randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { createReadStream } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { request } from 'node:http';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';
import { isDeepStrictEqual } from 'node:util';
import { runMixedLoad, MixedLoadFailure } from './observed-scheduler.mjs';
import { machineStatus, runHeldAdmission } from '../../workers/machine-held-app/run-admission.mjs';
import { runCapacityHeldProbe } from './capacity-held.mjs';
import { capacityEvidence } from './capacity-evidence.mjs';
import { registryLifetime, durableRegistryInvariants } from './registry-lifetime.mjs';
import { startCapacityObserver } from './capacity-observer.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const [seconds = '120', output, ...options] = process.argv.slice(2);
if (!/^\d{1,4}$/.test(seconds) || +seconds < 1 || +seconds > 1800 || !output ||
    options.some(option => !['--reactors', '--held-load', '--noop', '--talos-only', '--keto-only', '--idle-sample', '--post-drain', '--continuity', '--observe-during-load', '--authority-evidence', '--inject-route-drift'].includes(option)) || new Set(options).size !== options.length) {
  throw Error('Usage: node capacity-local.mjs <1–1800 seconds> <new evidence file> [--reactors] [--held-load | --noop | --talos-only | --keto-only] [--idle-sample] [--post-drain] [--continuity] [--observe-during-load] [--authority-evidence] [--inject-route-drift]');
}
const mode = options.includes('--reactors');
const heldLoad = options.includes('--held-load');
const controls = ['noop', 'talos-only', 'keto-only'].filter(name => options.includes(`--${name}`));
if (controls.length > 1) throw Error('Choose one control mode');
const controlMode = controls[0];
const noop = Boolean(controlMode);
const idleSample = options.includes('--idle-sample');
const observeDuringLoad = options.includes('--observe-during-load');
const authorityEvidence = options.includes('--authority-evidence');
if (heldLoad && noop) throw Error('--noop cannot be combined with --held-load');
const postDrain = options.includes('--post-drain');
const continuity = options.includes('--continuity');
if (continuity && !postDrain) throw Error('Continuity requires the unpolled post-drain profile');
const localFlags = continuity ? { MAPI_LOCAL_CONTINUITY: '1' } : {};
const injectRouteDrift = options.includes('--inject-route-drift');
if (injectRouteDrift && (controlMode || !mode || !authorityEvidence || heldLoad || idleSample || observeDuringLoad || postDrain)) {
  throw Error('Route drift injection requires unpolled joined reactors with authority evidence');
}
if (postDrain && (controlMode !== 'talos-only' || !mode || !authorityEvidence || idleSample || observeDuringLoad)) {
  throw Error('Post-drain checks require unpolled Talos-only reactors and authority evidence');
}
const projectKeys = [7_000, 3_000];
const rate = 100;
const ensure = (condition, label) => { if (!condition) throw Error(label); };
const pathname = '/_mapi/machine/project/status';
const operator = randomBytes(32).toString('hex');
const hmac = randomBytes(32).toString('hex');
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 4096, privateKeyEncoding: { type: 'pkcs1', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
const master = Buffer.from(JSON.stringify({ id: 'master-key.pem', pem: privateKey })).toString('base64');
const names = Object.fromEntries(['app', 'talos', 'keto', 'tenant', 'hold', 'outage'].map(name => [name, `mapi-capacity-${name}`]));
const reactors = {};
const shutdown = new AbortController();
let child;
const probes = [];

async function port() {
  const socket = createServer().listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const number = socket.address().port;
  await new Promise(done => socket.close(done));
  return number;
}

const listen = await port();
const inspector = await port();
const state = await mkdtemp(resolve(tmpdir(), 'mapi-machine-capacity-'));
const configFiles = Object.keys(names).map(name => resolve(state, `${name}.json`));
const origins = [`http://localhost:${listen}`, `http://localhost:${listen + 1}`];
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => shutdown.abort());
const rpc = (binding, target, entrypoint) => ({ binding, service: names[target], ...(entrypoint ? { entrypoint } : {}) });
const binding = (name, class_name, target) => ({ name, class_name, ...(target ? { script_name: names[target] } : {}) });

async function writeConfigs(scopes) {
  const projects = JSON.stringify(scopes.map(scope => scope.projectId));
  const allowed = JSON.stringify(scopes);
  const common = (name, path, vars, objects = [], services = []) => ({
    name: names[name], main: resolve(root, path), compatibility_date: '2026-11-18',
    workers_dev: false, preview_urls: false, vars, services,
    durable_objects: { bindings: objects },
    migrations: objects.some(row => !row.script_name) ? [{ tag: 'v1', new_sqlite_classes: objects.filter(row => !row.script_name).map(row => row.class_name) }] : [],
  });
  const configs = [
    common('app', 'src/experiments/talos-machine-composition/capacity-worker.mjs', {
      ...localFlags, MAPI_MASTER_KEY: master, MAPI_OPERATOR_TOKEN: operator, MAPI_APP_ORIGIN: origins[0], MAPI_LOCAL_TEST: '1',
      MAPI_MACHINE_ENABLED: '1', MAPI_MACHINE_EVIDENCE: '1', TALOS_MACHINE_FIXTURES: allowed,
      ...(authorityEvidence ? { MAPI_CAPACITY_AUTHORITY_EVIDENCE: '1' } : {}),
      ...(injectRouteDrift ? { MAPI_CAPACITY_INJECT_ROUTE_DRIFT: '1', MAPI_CAPACITY_ORIGINS: JSON.stringify(scopes.map((scope, index) => ({ ...scope, origin: origins[index] }))) } : {}),
      ...(noop ? { MAPI_CAPACITY_NOOP: '1', MAPI_CAPACITY_ARM: controlMode, MAPI_CAPACITY_ORIGINS: JSON.stringify(scopes.map((scope, index) => ({ ...scope, origin: origins[index] }))) } : {}),
    }, [binding('NEXTGEN_APPLICATION', 'NextgenApplication'), binding('PROJECT_REGISTRY', 'ProjectRegistry'), binding('PROJECTS', 'TalosProject', 'talos'), ...(authorityEvidence ? [binding('AUTHORITY_GRAPHS', 'MachineGraph', 'keto')] : [])], [
      rpc('TALOS_MACHINE', 'outage', 'OutageTalos'), rpc('MAPI_MACHINE_PERMISSION', 'outage', 'OutagePermission'),
      rpc('MAPI_MACHINE_TENANTS', 'tenant'), rpc('GRANTS', 'keto', 'FixtureControl'),
      rpc('HOLD_CONTROL', 'hold', 'HoldControl'), rpc('OUTAGE_CONTROL', 'outage', 'OutageControl'),
    ]),
    common('talos', authorityEvidence ? 'src/experiments/talos-machine-composition/authority-talos-worker.mjs' : 'src/workers/talos/worker.mjs', { ...localFlags, TALOS_HMAC: hmac, TALOS_REACTOR_OBSERVATION: mode ? '1' : '0' }, [binding('PROJECTS', 'TalosProject')]),
    common('keto', authorityEvidence ? 'src/experiments/talos-machine-composition/authority-keto-worker.mjs' : 'src/experiments/keto-sqlite-do/machine-staging/worker.js', {
      MAPI_KETO_FIXTURES: allowed, MAPI_KETO_LIFECYCLE_DIAGNOSTICS: mode ? '1' : '0',
    }, [binding('GRAPH', 'MachineGraph')]),
    common('tenant', 'src/workers/machine-stage/tenant-worker.js', {
      MAPI_MACHINE_TENANT_MAP: JSON.stringify(scopes.map(({ projectId, tenantId }) => ({ projectId, tenantId }))),
    }),
    common('hold', 'src/workers/machine-held-gate/worker.mjs', { SYNTHETIC_PROJECTS: projects }, [binding('HOLD', 'HoldCoordinator')], [rpc('TALOS_MACHINE', 'talos', 'TalosMachine')]),
    common('outage', 'src/workers/machine-held-outage/worker.mjs', { SYNTHETIC_PROJECTS: projects }, [binding('OUTAGES', 'OutageState')], [rpc('TALOS_MACHINE', 'hold', 'HeldTalosMachine'), rpc('KETO_PERMISSION', 'keto', 'MachinePermission')]),
  ];
  await Promise.all(configs.map((config, i) => writeFile(configFiles[i], JSON.stringify(config), { mode: 0o600 })));
}

function observeLog(stream) {
  let pending = '';
  stream.setEncoding('utf8');
  stream.on('data', chunk => {
    const lines = (pending + chunk).split(/\r?\n/);
    pending = lines.pop()?.slice(-4096) ?? '';
    for (const line of lines) {
      const match = line.match(/\{"event":"mapi\.(talos|keto)\.reactor","phase":"(start|ready|failed)","reason":"(initial|retry|quota)"(?:,"linearMemoryBytes":(\d+))?\}/);
      if (!match) continue;
      const [, service, phase, reason, bytes] = match;
      const key = `${service}.${phase}.${reason}`;
      const count = reactors[key] ??= { count: 0, maxReadyLinearMemoryBytes: 0 };
      count.count++;
      if (bytes) count.maxReadyLinearMemoryBytes = Math.max(count.maxReadyLinearMemoryBytes, Number(bytes));
    }
  });
}

function start() {
  shutdown.signal.throwIfAborted();
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(CLOUDFLARE_|CF_API_|OP_)/.test(key)));
  child = spawn(process.execPath, [resolve(root, 'node_modules/wrangler/bin/wrangler.js'), 'dev', '--local',
    ...configFiles.flatMap(path => ['--config', path]), '--ip', '127.0.0.1', '--port', String(listen),
    '--inspector-port', String(inspector), '--persist-to', resolve(state, 'storage')], {
    cwd: root, env: { ...env, WRANGLER_SEND_METRICS: 'false', WRANGLER_LOG_PATH: resolve(state, 'wrangler.log') },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  observeLog(child.stdout);
  observeLog(child.stderr);
}

async function stop() {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  const exited = once(child, 'exit');
  child.kill('SIGTERM');
  await exited;
}

function call(index, path, { method = 'GET', data, token, headers, fixture = false, timeoutMs = 30_000 } = {}) {
  return new Promise((done, reject) => {
    const signal = AbortSignal.any([shutdown.signal, AbortSignal.timeout(timeoutMs)]);
    const req = request({ hostname: '127.0.0.1', port: listen, path, method, signal, headers: {
      host: new URL(origins[index]).host,
      ...(token ? { authorization: `Bearer ${token}` } : {}),
      ...(fixture ? { 'x-fixture-token': operator } : {}), ...headers,
    } }, res => {
      const chunks = [];
      let size = 0;
      res.on('error', reject);
      res.on('data', chunk => {
        size += chunk.length;
        if (size > 32_768) req.destroy(Error('Oversized local response'));
        else chunks.push(chunk);
      });
      res.on('end', () => {
        let body;
        try { body = JSON.parse(Buffer.concat(chunks).toString()); } catch {}
        done({ status: res.statusCode, body, bytes: size });
      });
    });
    req.on('error', reject);
    req.end(data === undefined ? undefined : JSON.stringify(data));
  });
}

async function ready() {
  for (let attempt = 0; attempt < 300; attempt++) {
    shutdown.signal.throwIfAborted();
    if (child.exitCode !== null || child.signalCode !== null) break;
    try { if ((await call(0, '/__fixture/health', { fixture: true, timeoutMs: 1_000 })).status === 200) return; } catch {}
    await sleep(100);
  }
  throw Error('Local Wrangler did not become ready');
}

const control = (route, operation, input) => call(0, `/__fixture/${route}`, { method: 'POST', fixture: true, data: { operation, input } });
const machine = (index, token, headers) => call(index, pathname, { token, headers, timeoutMs: 10_000 });
async function evidence(index, timeoutMs = 30_000, constructions, routes, boundary) {
  const result = await call(index, '/__fixture/evidence', { fixture: true, timeoutMs,
    headers: boundary ? { 'x-continuity-boundary': '1' } : {} });
  ensure(result.status === 200 && result.body?.owner && result.body?.registry, 'Missing owner or registry evidence');
  // Keep the strict comparator's input and the held-admission matrix intact.
  const { fixtureConstruction, ...registry } = result.body.registry;
  ensure(typeof fixtureConstruction === 'string' && fixtureConstruction.length > 0, 'Missing fixture constructor');
  if (constructions) constructions[index] = fixtureConstruction;
  const { fixtureRoute, boundary: extra, ...rest } = result.body;
  if (boundary) boundary[index] = { ...extra, registry, owner: rest.owner, route: fixtureRoute };
  if (routes) routes[index] = fixtureRoute;
  return { ...rest, registry };
}

async function artifacts() {
  const paths = ['worker/generated/nextgen.wasm', '.mapi/talos-poc/talos.wasm', '.mapi/keto-sqlite-do/reactor.wasm'];
  return Object.fromEntries(await Promise.all(paths.map(async path => {
    const sha = createHash('sha256');
    let bytes = 0;
    for await (const chunk of createReadStream(resolve(root, path))) { sha.update(chunk); bytes += chunk.length; }
    return [path, { bytes, sha256: sha.digest('hex') }];
  })));
}

let step = 'bootstrap';
try {
  const inputArtifacts = await artifacts();
  const versions = Object.fromEntries(await Promise.all(['wrangler', 'workerd'].map(async name => {
    const pkg = JSON.parse(await readFile(resolve(root, 'node_modules', name, 'package.json'), 'utf8'));
    return [name, pkg.version];
  })));
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
  const source = { revision: git('rev-parse', 'HEAD'), trackedOrUntrackedChanges: Boolean(git('status', '--porcelain')) };
  await writeConfigs([]);
  start(); await ready();
  ensure((await call(0, '/__fixture/health')).status === 404, 'Local control requires authentication');
  const a = await call(0, '/_mapi/admin/init', { method: 'POST', token: operator, data: { name: 'Capacity A' } });
  const b = await call(0, '/_mapi/admin/projects', { method: 'POST', token: operator, data: { name: 'Capacity B', origin: origins[1] } });
  ensure(a.status === 200 && b.status === 200 && a.body?.projectId && b.body?.projectId && a.body.projectId !== b.body.projectId, 'Project bootstrap failed');
  const scopes = [a.body.projectId, b.body.projectId].map((projectId, i) => ({ projectId, tenantId: `capacity-tenant-${i}`, principalId: `capacity-principal-${i}` }));
  await stop();
  await writeConfigs(scopes);
  start(); await ready();
  step = 'held and outage checks';
  const scopedControl = (route, operation, { fixture, ...input }) => control(route, operation, { ...input, projectId: scopes[fixture].projectId });
  const grant = async (fixture, grant) => (await control('grant', null, { fixture, grant })).status;
  const matrix = await runHeldAdmission({
    evidence, grant, key: (operation, input) => control('key', operation, input),
    machine: async (index, token, headers) => machineStatus(await machine(index, token, headers)),
    hold: (operation, input) => scopedControl('hold', operation, input),
    outage: (operation, input) => scopedControl('outage', operation, input),
  }, undefined, undefined, authorityEvidence ? async fixture => {
    const result = await control('authority-evidence', null, { fixture });
    ensure(result.status === 200, 'Authority evidence unavailable');
    return result.body;
  } : undefined);
  console.log('Local held-revoke and dependency-outage checks passed.');

  step = 'key preparation';
  const keys = projectKeys.map(count => new Array(count));
  const prepare = Date.now();
  for (let fixture = 0; fixture < keys.length; fixture++) {
    ensure(await grant(fixture, true) === 204, 'Synthetic permission grant failed');
    for (let first = 0; first < projectKeys[fixture]; first += 4) {
      await Promise.all(Array.from({ length: Math.min(4, projectKeys[fixture] - first) }, async (_, offset) => {
        const result = await control('key', 'issue', { fixture, kind: 'allowed', requestId: randomUUID() });
        ensure(result.status === 201 && typeof result.body?.secret === 'string', `Synthetic issue failed (${result.status})`);
        keys[fixture][first + offset] = result.body.secret;
      }));
    }
  }
  if (heldLoad) {
    for (let fixture = 0; fixture < 2; fixture++) {
      const probe = { fixture, requestId: randomUUID(), needsRetirement: true };
      probes.push(probe);
      const result = await control('key', 'issue', { fixture, kind: 'allowed', requestId: probe.requestId });
      if (result.status === 201 && typeof result.body?.keyId === 'string') probe.keyId = result.body.keyId;
      ensure(probe.keyId && typeof result.body?.secret === 'string', 'Probe key setup failed');
      probe.secret = result.body.secret;
    }
  }
  const preparedMs = Date.now() - prepare;
  console.log(`Prepared ${projectKeys.join(' / ')} local keys in ${preparedMs} ms.`);

  // The two SQLite reads are outside the strict RPC bracket. They never
  // invoke a Worker, keep it resident or supply an authorization decision.
  const reader = continuity ? await import('./continuity-readback.mjs') : null;
  const firstBoundary = continuity ? [] : null, lastBoundary = continuity ? [] : null;
  function readBoundary() {
    try { return reader.readStores(state, scopes, origins, projectKeys); }
    catch { return null; } // Keep raw SQL and path errors private. Fail the supplemental verdict.
  }
  const firstStores = continuity ? readBoundary() : null;
  step = 'timed load';
  const firstConstruction = [], lastConstruction = [], firstRoutes = [], lastRoutes = [];
  const before = await Promise.all(keys.map((_, index) => evidence(index, 30_000, firstConstruction, firstRoutes, firstBoundary)));
  const starts = structuredClone(reactors);
  const successful = [0, 0];
  const attempts = [0, 0];
  const statuses = {};
  const loadStartedAt = new Date().toISOString();
  const offerDeadline = performance.now() + +seconds * 1000;
  const observer = observeDuringLoad ? startCapacityObserver(index => evidence(index, 1500), { signal: shutdown.signal, deadline: offerDeadline }) : null;
  const slotObservations = [];
  const loopDelay = monitorEventLoopDelay({ resolution: 10 });
  loopDelay.enable();
  const loadPromise = runMixedLoad({ observe: observation => slotObservations.push(observation), durationMs: +seconds * 1000, maxOutstanding: 128, signal: shutdown.signal, operations: {
    verify: { rate, async run({ sequence, markSent }) {
      const slot = sequence % 10;
      const index = slot < 7 ? 0 : 1;
      const group = Math.floor(sequence / 10);
      const key = (index === 0 ? group * 7 + slot : group * 3 + slot - 7) % projectKeys[index];
      attempts[index]++;
      let result;
      try { markSent(); result = await machine(index, keys[index][key], noop ? { 'x-capacity-noop': '1', 'x-fixture-token': operator } : undefined); }
      catch (error) { throw new MixedLoadFailure(error?.name === 'AbortError' ? 'timeout' : 'transport'); }
      statuses[result.status] = (statuses[result.status] ?? 0) + 1;
      if (result.status !== 200 || !isDeepStrictEqual(result.body, { ready: true })) throw new MixedLoadFailure('response');
      successful[index]++;
    } },
  } });
  const timedLoad = loadPromise.finally(() => { if (observer) void observer.stop(); }).then(load => ({
    load, drainedAt: new Date().toISOString(),
    reactorLoad: Object.fromEntries(Object.entries(reactors).map(([key, value]) => [key, value.count - (starts[key]?.count ?? 0)])),
  }));
  const probeClient = {
    hold: (operation, { fixture, ...input }) => call(0, '/__fixture/hold', { method: 'POST', fixture: true, timeoutMs: 3000, data: { operation, input: { ...input, projectId: scopes[fixture].projectId } } }),
    key: (operation, input) => call(0, '/__fixture/key', { method: 'POST', fixture: true, timeoutMs: 3000, data: { operation, input } }),
    machine: (fixture, token) => machine(fixture, token),
  };
  const probePromise = heldLoad ? Promise.all(probes.map((key, fixture) => runCapacityHeldProbe(probeClient, fixture, key, {
    offering: () => !shutdown.signal.aborted && performance.now() < offerDeadline,
    successCount: fixture => successful[fixture],
  }))) : Promise.resolve(null);
  const [loadResult, probeResult] = await Promise.allSettled([timedLoad, probePromise]);
  loopDelay.disable();
  const clientTiming = { slots: slotObservations.sort((a, b) => a.sequence - b.sequence), eventLoopDelayNs: { min: loopDelay.min, max: loopDelay.max, mean: loopDelay.mean, p99: loopDelay.percentile(99) } };
  const observerCounts = observer ? await observer.stop() : null;
  if (probeResult.status === 'fulfilled' && probeResult.value) probeResult.value.forEach((result, fixture) => { if (result.cleanup) probes[fixture].needsRetirement = false; });
  if (loadResult.status !== 'fulfilled' || probeResult.status !== 'fulfilled') throw Error('Load or probe failed');
  const { load, drainedAt: loadDrainedAt, reactorLoad } = loadResult.value;
  const heldResults = probeResult.value;
  if (injectRouteDrift) {
    step = 'inject local route drift after load';
    ensure((await control('registry-drift', null, { fixture: 0 })).status === 204, 'Local route drift injection failed');
  }
  const observations = await Promise.allSettled(keys.map((_, index) => evidence(index, 30_000, lastConstruction, lastRoutes, lastBoundary)));
  const ownerEvidence = observations.map((observation, index) => {
    if (observation.status !== 'fulfilled') return { stableStateAndExpectedStarts: false, observationUnavailable: true };
    return capacityEvidence(before[index], observation.value, noop ? 0 : successful[index]);
  });
  const lifetime = registryLifetime(firstConstruction, lastConstruction, ownerEvidence);
  let readback;
  if (continuity) {
    const lastStores = readBoundary();
    try {
      for (const i of [0, 1]) {
        firstBoundary[i].store = firstStores[i];
        lastBoundary[i].store = lastStores[i];
      }
      readback = reader.checkBoundaries(firstBoundary, lastBoundary, lifetime);
    } catch {
      readback = { stable: false, beforeReadable: !!firstStores, afterReadable: !!lastStores };
    }
  }
  // Capture the original, strict lifetime verdict before any fresh request.
  // Exercise the full app after the isolated load, never as a keepalive.
  let recovery;
  if (postDrain) {
    step = 'post-drain authorization checks';
    // This is a caller trace of post-drain checks. Keep the measured load
    // window and its strict registry verdict independent of these samples.
    const trace = randomUUID();
    let sequence = 0;
    async function observe(step, run) {
      const start = performance.now();
      let status = 0;
      try { status = await run(); return status; }
      finally {
        console.log(JSON.stringify({ event: 'talos.local.decision', trace, sequence: ++sequence,
          step, status, elapsedMs: performance.now() - start }));
      }
    }
    const status = (step, fixture, key) => observe(step, async () => machineStatus(await machine(fixture, key)));
    const [a, b] = keys.map(group => group[0]);
    const snapshot = () => Promise.all([evidence(0), evidence(1)]);
    ensure(await status('allow', 0, a) === 200 && await status('neighbor', 1, b) === 200, 'Fresh allowed requests failed');
    ensure(await observe('withdraw', () => grant(0, false)) === 204, 'Local grant withdrawal failed');
    const deniedBefore = await snapshot();
    const foreign = await status('foreign', 0, b);
    const withdrawn = await status('withdrawn', 0, a);
    const deniedAfter = await snapshot();
    const neighbor = await status('neighbor', 1, b);
    ensure(foreign === 401 && withdrawn === 403 && neighbor === 200, 'Unexpected post-drain decision');
    ensure(isDeepStrictEqual(deniedBefore, deniedAfter), 'Denied calls changed authority or owner evidence');
    recovery = { allowed: 2, foreign, withdrawn, neighbor, deniedStateUnchanged: true };
    try {
      ensure(await observe('restore', () => grant(0, true)) === 204, 'Recovery grant failed');
      ensure(await status('restored', 0, a) === 200, 'Same principal did not recover');
    } finally {
      ensure(await observe('retire', () => grant(0, false)) === 204, 'Recovery cleanup failed');
    }
    ensure(await status('retired', 0, a) === 403, 'Recovery grant still live');
  }
  let restartProbe;
  if (continuity) {
    step = 'separate post-drain restart probe';
    const { recoveryProbe, ProbeFailure } = await import('./continuity-recovery.mjs');
    try {
      restartProbe = await recoveryProbe({control, grant, keys,
        status: async (index, key) => machineStatus(await machine(index, key)),
        snapshot: () => Promise.all([evidence(0),evidence(1)]),
        readAudit: count => reader.readStores(state, scopes, origins, projectKeys, count)[0].authority,
        restart: async () => { await stop(); start(); await ready(); },
      });
    } catch (error) {
      // Keep the strict report and exit code even if this separate probe fails.
      restartProbe = { failed: true, reason: error instanceof ProbeFailure ? error.message : 'probe unavailable' };
    }
  }
  let idle;
  if (idleSample) {
    const idleStartedAt = new Date().toISOString();
    let interrupted = false;
    try { await sleep(15_000, undefined, { signal: shutdown.signal }); }
    catch (error) {
      if (!shutdown.signal.aborted) throw error;
      interrupted = true;
    }
    idle = { idleStartedAt, idleEndedAt: new Date().toISOString(), interrupted };
  }
  const durableRegistry = durableRegistryInvariants(before, observations, firstRoutes, lastRoutes);
  const report = { qualified: false, environment: 'loopback-workerd', ...(noop ? { measurementScope: `loopback-${controlMode}-control` } : {}), source,
    runtime: { node: process.version, platform: process.platform, architecture: process.arch, ...versions },
    artifacts: inputArtifacts, projectKeys, preparedMs, rate, matrix, loadStartedAt, loadDrainedAt, load, clientTiming, statuses, attempts, successful, ownerEvidence,
    ...(heldLoad ? { heldLoad: heldResults } : {}),
    ...(postDrain ? { postDrain: recovery } : {}),
    registryLifetime: lifetime, ...(continuity ? { readback, restartProbe } : {}),
    durableRegistry,
    ...(injectRouteDrift ? { injectedRouteDrift: true } : {}),
    ...(observer ? { duringLoadObserver: observerCounts } : {}),
    ...(idleSample ? { idle } : {}),
    ...(mode ? { reactorLoad, reactorObservations: reactors } : {}) };
  await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  console.log(JSON.stringify(report));
  if (!durableRegistry.complete || !durableRegistry.schemaUnchanged || !durableRegistry.routesUnchanged ||
      load.interrupted || idle?.interrupted || (heldLoad && heldResults.some(result => !result.passed)) || ownerEvidence.some(row => !row.stableStateAndExpectedStarts) ||
      load.operations.verify.errors > 0 || load.operations.verify.skipped > 0) process.exitCode = 1;
} catch (error) {
  console.error(`Local capacity fixture failed during ${step}. ${error?.message ?? 'Unknown failure'}`);
  process.exitCode = 1;
} finally {
  // The database is disposable, but retire any separately issued probe whose
  // normal cleanup did not finish before stopping the local fixture.
  for (let fixture = 0; fixture < probes.length; fixture++) {
    if (!probes[fixture].needsRetirement) continue;
    try {
      const probe = probes[fixture];
      if (!probe.keyId) {
        const replay = await call(0, '/__fixture/key', { method: 'POST', fixture: true, timeoutMs: 3000, data: { operation: 'issue', input: { fixture, kind: 'allowed', requestId: probe.requestId } } });
        if (replay.status === 201 && typeof replay.body?.keyId === 'string') probe.keyId = replay.body.keyId;
      }
      if (!probe.keyId) { process.exitCode = 1; continue; }
      const result = await call(0, '/__fixture/key', { method: 'POST', fixture: true, timeoutMs: 3000, data: { operation: 'revoke', input: { fixture, keyId: probe.keyId } } });
      if (![204, 409].includes(result.status)) process.exitCode = 1;
    } catch { process.exitCode = 1; }
  }
  await stop();
  await rm(state, { recursive: true, force: true });
}

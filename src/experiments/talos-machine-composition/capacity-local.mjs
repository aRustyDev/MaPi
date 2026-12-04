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
import { runMixedLoad, MixedLoadFailure } from '../keto-sqlite-do/mixed-scheduler.mjs';
import { machineStatus, runHeldAdmission } from '../../workers/machine-held-app/run-admission.mjs';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const [seconds = '120', output, mode, ...extra] = process.argv.slice(2);
if (!/^\d{1,4}$/.test(seconds) || +seconds < 1 || +seconds > 1800 || !output ||
    (mode !== undefined && mode !== '--reactors') || extra.length) {
  throw Error('Usage: node capacity-local.mjs <1–1800 seconds> <new evidence file> [--reactors]');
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
      MAPI_MASTER_KEY: master, MAPI_OPERATOR_TOKEN: operator, MAPI_APP_ORIGIN: origins[0], MAPI_LOCAL_TEST: '1',
      MAPI_MACHINE_ENABLED: '1', MAPI_MACHINE_EVIDENCE: '1', TALOS_MACHINE_FIXTURES: allowed,
    }, [binding('NEXTGEN_APPLICATION', 'NextgenApplication'), binding('PROJECT_REGISTRY', 'ProjectRegistry'), binding('PROJECTS', 'TalosProject', 'talos')], [
      rpc('TALOS_MACHINE', 'outage', 'OutageTalos'), rpc('MAPI_MACHINE_PERMISSION', 'outage', 'OutagePermission'),
      rpc('MAPI_MACHINE_TENANTS', 'tenant'), rpc('GRANTS', 'keto', 'FixtureControl'),
      rpc('HOLD_CONTROL', 'hold', 'HoldControl'), rpc('OUTAGE_CONTROL', 'outage', 'OutageControl'),
    ]),
    common('talos', 'src/workers/talos/worker.mjs', { TALOS_HMAC: hmac, TALOS_REACTOR_OBSERVATION: mode ? '1' : '0' }, [binding('PROJECTS', 'TalosProject')]),
    common('keto', 'src/experiments/keto-sqlite-do/machine-staging/worker.js', {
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
async function evidence(index) {
  const result = await call(index, '/__fixture/evidence', { fixture: true });
  ensure(result.status === 200 && result.body?.owner && result.body?.registry, 'Missing owner or registry evidence');
  return result.body;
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
  });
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
  const preparedMs = Date.now() - prepare;
  console.log(`Prepared ${projectKeys.join(' / ')} local keys in ${preparedMs} ms.`);

  step = 'timed load';
  const before = await Promise.all(keys.map((_, index) => evidence(index)));
  const starts = structuredClone(reactors);
  const successful = [0, 0];
  const attempts = [0, 0];
  const statuses = {};
  const loadStartedAt = new Date().toISOString();
  const load = await runMixedLoad({ durationMs: +seconds * 1000, maxOutstanding: 128, signal: shutdown.signal, operations: {
    verify: { rate, async run({ sequence }) {
      const slot = sequence % 10;
      const index = slot < 7 ? 0 : 1;
      const group = Math.floor(sequence / 10);
      const key = (index === 0 ? group * 7 + slot : group * 3 + slot - 7) % projectKeys[index];
      attempts[index]++;
      let result;
      try { result = await machine(index, keys[index][key]); }
      catch (error) { throw new MixedLoadFailure(error?.name === 'AbortError' ? 'timeout' : 'transport'); }
      statuses[result.status] = (statuses[result.status] ?? 0) + 1;
      if (result.status !== 200 || !isDeepStrictEqual(result.body, { ready: true })) throw new MixedLoadFailure('response');
      successful[index]++;
    } },
  } });
  const loadDrainedAt = new Date().toISOString();
  const reactorLoad = Object.fromEntries(Object.entries(reactors).map(([key, value]) => [key, value.count - (starts[key]?.count ?? 0)]));
  const observations = await Promise.allSettled(keys.map((_, index) => evidence(index)));
  const ownerEvidence = observations.map((observation, index) => {
    if (observation.status !== 'fulfilled') return { stableStateAndExpectedStarts: false, observationUnavailable: true };
    const row = observation.value;
    const initial = before[index];
    const expected = structuredClone(initial);
    expected.owner.handlerStarts += successful[index];
    return { stableStateAndExpectedStarts: isDeepStrictEqual(row, expected),
      starts: row.owner.bootId === initial.owner.bootId ? row.owner.handlerStarts - initial.owner.handlerStarts : null,
      changes: row.owner.bootId === initial.owner.bootId ? row.owner.changes - initial.owner.changes : null,
      auditEvents: row.owner.bootId === initial.owner.bootId ? row.owner.auditEvents - initial.owner.auditEvents : null };
  });
  const report = { qualified: false, environment: 'loopback-workerd', source,
    runtime: { node: process.version, platform: process.platform, architecture: process.arch, ...versions },
    artifacts: inputArtifacts, projectKeys, preparedMs, rate, matrix, loadStartedAt, loadDrainedAt, load, statuses, attempts, successful, ownerEvidence,
    ...(mode ? { reactorLoad, reactorObservations: reactors } : {}) };
  await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  console.log(JSON.stringify(report));
  if (load.interrupted || ownerEvidence.some(row => !row.stableStateAndExpectedStarts) ||
      load.operations.verify.errors > 0 || load.operations.verify.skipped > 0) process.exitCode = 1;
} catch (error) {
  console.error(`Local capacity fixture failed during ${step}. ${error?.message ?? 'Unknown failure'}`);
  process.exitCode = 1;
} finally {
  await stop();
  await rm(state, { recursive: true, force: true });
}

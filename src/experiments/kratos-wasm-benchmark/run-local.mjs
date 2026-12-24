import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = resolve(here, '../../..');
const source = '1f65ad4b72d16a84fdf4b51db54b3fdf2472e866';
const fixturePath = 'src/experiments/kratos-workers-poc';
const [buildArg, ...flags] = process.argv.slice(2);
const comparisonFlag = '--compare-setup=';
const rustWhoamiFlag = '--rust-whoami=';
const rustLoginFlag = '--rust-login=';
const verifierABFlag = '--verifier-ab=';
const baselineArg = flags.find(flag => flag.startsWith(comparisonFlag))?.slice(comparisonFlag.length);
const rustWhoami = flags.find(flag => flag.startsWith(rustWhoamiFlag))?.slice(rustWhoamiFlag.length);
const rustLogin = flags.find(flag => flag.startsWith(rustLoginFlag))?.slice(rustLoginFlag.length);
const verifierAB = flags.find(flag => flag.startsWith(verifierABFlag))?.slice(verifierABFlag.length);
const rustArg = rustLogin || rustWhoami;
assert.ok(buildArg && flags.every(flag => ['--quick', '--profile', '--cpu', '--single-pair', '--browser-journey'].includes(flag)
  || (flag.startsWith(comparisonFlag) && baselineArg) || (flag.startsWith(rustWhoamiFlag) && rustWhoami)
  || (flag.startsWith(rustLoginFlag) && rustLogin) || (flag.startsWith(verifierABFlag) && verifierAB)),
'Usage: node run-local.mjs <local-kratos-build> [--quick|--single-pair] [--profile|--cpu|--browser-journey] [--compare-setup=<baseline-build>] [--rust-whoami=<rust-build>|--rust-login=<rust-build>] [--verifier-ab=<profile>]');
assert.ok(!rustWhoami || !rustLogin, 'choose one Rust workload');
assert.ok(!rustArg || baselineArg, 'provide both Go builds for the Rust comparison');
const quick = flags.includes('--quick');
const cpuOnly = flags.includes('--cpu');
assert.ok(!cpuOnly || !flags.includes('--profile'), 'choose one inspector mode');
const profile = flags.includes('--profile') || cpuOnly;
const browserJourney = flags.includes('--browser-journey');
assert.ok(!browserJourney || (rustLogin && !profile), 'browser journey requires the Rust login build and uses a host process sampler');
const verifierProfiles = verifierAB ? JSON.parse(await readFile(join(here, 'verifier-memory-profiles.json'), 'utf8')) : undefined;
assert.ok(!verifierAB || (browserJourney && verifierAB !== 'default' && Object.hasOwn(verifierProfiles, verifierAB)),
  'verifier A/B requires a browser journey and a named non-default memory profile');
const standard = quick
  ? { repetitions: 1, warmup: 1, samples: 2, concurrency: [1, 4], cold: profile ? 0 : 1, profile, cpuOnly }
  : profile ? { repetitions: 1, warmup: 6, samples: 20, concurrency: [1, 4], cold: 0, profile, cpuOnly }
    : { repetitions: flags.includes('--single-pair') ? 1 : 3, warmup: 20, samples: 100, concurrency: [1, 4], cold: 10, profile };
const options = browserJourney ? {
  ...standard, ...(verifierAB && standard.repetitions > 1 ? { repetitions: 2 } : {}),
  browserJourney: true, cold: quick ? 1 : 4, warmup: quick ? 1 : 4, samples: quick ? 2 : 12,
} : rustArg ? {
  ...standard, ...(rustLogin ? { loginOnly: true } : { whoamiOnly: true }), cold: 0,
  warmup: quick ? 1 : rustLogin ? 6 : 8, samples: quick ? 2 : rustLogin ? 20 : profile ? 60 : 30,
} : baselineArg ? {
  ...standard, compareSetup: true, cold: 0, warmup: quick ? 1 : 6, samples: quick ? 2 : 20,
} : standard;
const modules = ['worker.mjs', 'runtime.mjs', 'telemetry.mjs', 'wasm_exec.js', 'sql.js', 'identity.schema.txt', 'kratos.memory.txt', 'kratos.wasm'];
const build = resolve(buildArg);
const dependencies = resolve(process.env.MAPI_KRATOS_BENCHMARK_NODE_MODULES ?? join(root, 'node_modules'));
const scratch = await mkdtemp(join(tmpdir(), 'kratos-local-benchmark-'));
const fixture = join(scratch, fixturePath);
const write = (name, value) => console.log(JSON.stringify({ record: name, ...value }));

function command(file, args, opts = {}) {
  return execFileSync(file, args, { cwd: root, maxBuffer: 32 * 1024 * 1024, ...opts });
}

async function edit(file, changes) {
  let input = await readFile(file, 'utf8');
  for (const [original, replacement] of changes) {
    assert.equal(input.split(original).length, 2, 'pinned fixture hook must match exactly once: ' + original.slice(0, 70));
    input = input.replace(original, () => replacement);
  }
  await writeFile(file, input);
}

async function prepareBuild(input, instrumentedBuild) {
  await mkdir(instrumentedBuild);
  const pins = {};
  let moduleBytes = 0;
  for (const name of [...modules, 'kratos-verifier']) {
    // Use one exact native verifier binary for both Wasm arms.
    const moduleInput = join(name === 'kratos-verifier' && baselineArg ? resolve(baselineArg) : input, name);
    const contents = await readFile(moduleInput);
    pins[name] = createHash('sha256').update(contents).digest('hex');
    if (modules.includes(name)) moduleBytes += contents.length;
    await cp(moduleInput, join(instrumentedBuild, name));
  }
  const prepared = { instrumentedBuild, pins, moduleBytes };
  const workerPath = join(instrumentedBuild, 'worker.mjs');
  const runtimePath = join(instrumentedBuild, 'runtime.mjs');

  if (rustArg && (!profile || cpuOnly)) return prepared;

  // The Rust comparison leaves Go phase and response instrumentation off.
  await edit(workerPath, [
    ["import { invokeKratos } from './runtime.mjs';", "import { benchmarkMemory, invokeKratos } from './runtime.mjs';"],
    ['  const emailFlows = env.KRATOS_EMAIL_FLOWS', `  if (route === 'POST /__local_benchmark_memory' && env.KRATOS_FIXTURE === 'true' && env.KRATOS_BENCHMARK_MEMORY === 'true') {
    return Response.json(benchmarkMemory(await request.text()));
  }
  const emailFlows = env.KRATOS_EMAIL_FLOWS`],
  ]);
  await edit(runtimePath, [
    ["import { timing } from './telemetry.mjs';", `import { timing } from './telemetry.mjs';

let activeInstances = 0;
const memories = new Set();
let calibrationWasm;
let calibrationBuffer;

export function benchmarkMemory(command) {
  if (command === 'wasm') {
    calibrationWasm = new WebAssembly.Memory({ initial: 256 });
    memories.add(new WeakRef(calibrationWasm));
  } else if (command === 'buffer') {
    calibrationBuffer = new ArrayBuffer(4 * 1024 * 1024);
  } else if (command === 'release') {
    calibrationWasm = undefined;
    calibrationBuffer = undefined;
  } else if (command !== 'read') {
    throw new Error('unknown local benchmark memory command');
  }
  let trackedLinearBytes = 0;
  for (const reference of memories) {
    const memory = reference.deref();
    if (memory) trackedLinearBytes += memory.buffer.byteLength;
    else memories.delete(reference);
  }
  return { trackedLinearBytes, trackedInstances: memories.size, activeInstances, calibrationBufferBytes: calibrationBuffer?.byteLength ?? 0 };
}`],
  ]);
  if (rustArg) {
    await edit(runtimePath, [
      ['      const instance = await WebAssembly.instantiate(module, go.importObject);', `      const instance = await WebAssembly.instantiate(module, go.importObject);
      memories.add(new WeakRef(instance.exports.mem));`],
    ]);
    return prepared;
  }

  // Detailed Go phase and response instrumentation for the earlier experiment modes.
  await edit(workerPath, [
    ["signal: request.signal, telemetry: env.KRATOS_TIMINGS === 'true',", "signal: request.signal, telemetry: true, profileMemory: env.KRATOS_BENCHMARK_MEMORY === 'true',"],
    ['  const bodyless = [101, 204, 205, 304].includes(result.status);',
      "  if (result.benchmark) headers.set('x-mapi-local-benchmark', JSON.stringify(result.benchmark));\n  const bodyless = [101, 204, 205, 304].includes(result.status);"],
  ]);
  await edit(runtimePath, [
    ['abortBeforeDevice = false, telemetry = false })', 'abortBeforeDevice = false, telemetry = false, profileMemory = false })'],
    ['  const observations = timing(telemetry, [3, 4, 5, 6, 7, 8, 9, 10, 11, 12], undefined, storage',
      `  const benchmark = {};
  let goPhase;
  let phaseStart;
  const sqlWaits = new Map();
  async function sqlWait(work) {
    const phase = goPhase;
    if (!phase) return work();
    if (!sqlWaits.has(phase)) sqlWaits.set(phase, { active: 0, start: 0 });
    const entry = sqlWaits.get(phase);
    if (entry.active++ === 0) entry.start = performance.now();
    try { return await work(); }
    finally {
      if (--entry.active === 0) benchmark[phase + '_sql_wait_ms'] += performance.now() - entry.start;
    }
  }
  const names = {3: 'go_run', 4: 'verifier_rpc', 6: 'sql_dial', 7: 'socket_read', 8: 'socket_write', 10: 'sql_queries', 12: 'instance_setup'};
  const sink = sample => {
    const name = names[sample.boundary];
    if (name) {
      benchmark[name + '_ms'] = sample.duration_ms;
      benchmark[name + '_count'] = sample.count;
    }
  };
  const observations = timing(telemetry, [3, 4, 5, 6, 7, 8, 9, 10, 11, 12], sink, storage`],
    ['    signal,\n    abortBeforeDevice:', `    signal,
    benchmarkGoPhase(phase, starting, ms) {
      if (!['registry', 'routes', 'handler'].includes(phase)) throw new Error('unknown Go phase');
      goPhase = starting ? phase : undefined;
      if (profileMemory) {
        if (starting) phaseStart = Date.now();
        else (benchmark.phaseWindows ??= []).push([phase, phaseStart, Date.now()]);
      }
      if (starting) benchmark[phase + '_sql_wait_ms'] = 0;
      else benchmark[phase + '_elapsed_ms'] = ms;
    },
    abortBeforeDevice:`],
    ['        await deadline(socket.opened, timeout, close);', '        await sqlWait(() => deadline(socket.opened, timeout, close));'],
    ["() => deadline(reader.read(), ms, close)", "() => sqlWait(() => deadline(reader.read(), ms, close))"],
    ["() => deadline(writer.write(bytes), ms, close)", "() => sqlWait(() => deadline(writer.write(bytes), ms, close))"],
    ["        if (response.status === 204) return true;", `        const wait = response.headers.get('x-mapi-verifier-wait-ns');
        const peak = response.headers.get('x-mapi-verifier-peak');
        if (wait && /^\\d+$/.test(wait)) benchmark.verifier_queue_ms = Number(wait) / 1e6;
        if (peak && /^\\d+$/.test(peak)) benchmark.verifier_pending_peak = Number(peak);
        if (response.status === 204) return true;`],
    ['  try {\n    const go = new globalThis.Go();', '  let instantiated = false;\n  try {\n    const go = new globalThis.Go();'],
    ['      const image = await memoryImage();', `      const expand = !initialMemory;
      let start = performance.now();
      const image = await memoryImage();
      benchmark.image_wait_ms = performance.now() - start;
      benchmark.expanded_image_count = Number(expand);`],
    ['      const instance = await WebAssembly.instantiate(module, go.importObject);', `      start = performance.now();
      const instance = await WebAssembly.instantiate(module, go.importObject);
      benchmark.instantiate_ms = performance.now() - start;
      if (profileMemory) memories.add(new WeakRef(instance.exports.mem));
      instantiated = true;
      benchmark.active_instances_at_start = ++activeInstances;`],
    ['      memory.set(image);', `      start = performance.now();
      memory.set(image);
      benchmark.image_copy_ms = performance.now() - start;
      benchmark.image_copy_bytes = image.length;
      benchmark.linear_start_bytes = memory.byteLength;`],
    ['    return { ...JSON.parse(host.response), faultTriggered:',
      `    benchmark.linear_end_bytes = instance.exports.mem.buffer.byteLength;
    const start = performance.now();
    const reply = JSON.parse(host.response);
    benchmark.reply_decode_ms = performance.now() - start;
    return { ...reply, benchmark, faultTriggered:`],
    ['    observations.flush();', '    if (instantiated) activeInstances--;\n    observations.flush();'],
  ]);
  return prepared;
}

try {
  if (process.env.DOCKER_HOST) assert.ok(process.env.DOCKER_HOST.startsWith('unix://'), 'use a local Docker Unix socket');
  const dockerEndpoint = command('docker', ['context', 'inspect', '--format', '{{.Endpoints.docker.Host}}'], { encoding: 'utf8' }).trim();
  assert.ok(dockerEndpoint.startsWith('unix://'), 'use a local Docker context');
  const archive = command('git', ['archive', source, fixturePath]);
  command('tar', ['-x', '-C', scratch], { input: archive });
  const versions = {};
  for (const name of ['playwright', 'miniflare', 'workerd']) {
    versions[name] = JSON.parse(await readFile(join(dependencies, name, 'package.json'), 'utf8')).version;
  }
  await symlink(dependencies, join(scratch, 'node_modules'));
  await cp(join(here, 'benchmark.mjs'), join(fixture, 'benchmark.mjs'));
  await cp(join(here, 'whoami-parity.mjs'), join(fixture, 'whoami-parity.mjs'));
  await cp(join(here, 'login-parity.mjs'), join(fixture, 'login-parity.mjs'));
  await cp(join(here, 'browser-journey.mjs'), join(fixture, 'browser-journey.mjs'));
  if (browserJourney) await cp(join(here, 'process-sampler.py'), join(fixture, 'process-sampler.py'));
  await cp(join(here, 'inspect-worker.mjs'), join(fixture, 'inspect-worker.mjs'));
  const ledger = JSON.parse(await readFile(join(fixture, 'fixtures/browser-contract.json'), 'utf8'));
  const stockImage = ledger.stock['v26.2.0'].image;
  const postgresImage = ledger.profile.postgresImage;
  for (const image of [stockImage, postgresImage]) command('docker', ['image', 'inspect', image]);
  await edit(join(fixture, 'compose.yml'), [
    ['image: postgres:17-alpine', `image: ${postgresImage}\n    pull_policy: never`],
    ['image: ${KRATOS_STOCK_IMAGE:-oryd/kratos:v26.2.0}', `image: ${stockImage}\n    pull_policy: never`],
  ]);

  await edit(join(fixture, 'control.mjs'), [
    ["import { testEmailFlows } from './email-flows.mjs';", "import { testEmailFlows } from './email-flows.mjs';\nimport { runBenchmark } from './benchmark.mjs';\nimport { profileWorker } from './inspect-worker.mjs';"],
    ['port: 4456, telemetry:', "port: 4456, ...(process.env.MAPI_KRATOS_INSPECTOR === 'true' ? { inspectorPort: 0, inspectorHost: '127.0.0.1' } : {}), telemetry:"],
    ["KRATOS_FIXTURE: 'true', KRATOS_EMAIL_FLOWS:", "KRATOS_FIXTURE: 'true', KRATOS_BENCHMARK_MEMORY: String(process.env.MAPI_KRATOS_INSPECTOR === 'true'), KRATOS_EMAIL_FLOWS:"],
    ['    let contract;', `    {
      const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
      const sqlIds = ids => {
        assert.ok(ids.every(id => uuid.test(id)), 'fixture session ids');
        return ids.map(id => "'" + id + "'").join(',');
      };
      const query = sql => execFileSync('docker', [...composeArgs, 'exec', '-T', 'postgres', 'psql',
        '-U', 'kratos', '-d', 'kratos', '-X', '-qAt', '-v', 'ON_ERROR_STOP=1'], { env, input: sql, encoding: 'utf8' }).trim();
      const readback = async ids => {
        const rows = query("SELECT id,active FROM sessions WHERE id IN (" + sqlIds(ids) + ");");
        const byId = new Map(rows.split('\\n').map(row => row.split('|')));
        assert.ok(ids.every(id => byId.has(id)), 'database readback contains every session');
        return ids.map(id => byId.get(id) === 't');
      };
      await runBenchmark({
        browser, base, password, revokeBase, readback, restartRuntime, stockBase, admin, query,
        createIsolationIdentity: async () => {
          const email = 'neighbor@example.invalid';
          const secret = randomBytes(24).toString('hex');
          const response = await fetch(admin + '/identities', {
            method: 'POST', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ schema_id: 'default', traits: { email }, credentials: { password: { config: { password: secret } } } }),
          });
          assert.equal(response.status, 201, 'isolation fixture creates a second identity');
          return { email, password: secret, id: (await response.json()).id };
        },
        openProfiler: process.env.MAPI_KRATOS_INSPECTOR === 'true' ? async () => profileWorker(await runtime.getInspectorURL(), JSON.parse(process.env.MAPI_KRATOS_BENCHMARK_OPTIONS).cpuOnly ? undefined : async command => {
          const response = await fetch(base + '/__local_benchmark_memory', {
            method: 'POST', body: command, signal: AbortSignal.timeout(10000),
          });
          assert.equal(response.status, 200, 'local isolate memory probe');
          return response.json();
        }) : undefined,
        cost: hash.match(/^\\$argon2id\\$v=19\\$(m=\\d+,t=\\d+,p=\\d+)\\$/)?.[1],
        removeSessions: async ids => {
          if (ids.length === 0) return;
          const list = sqlIds(ids);
          assert.equal(query("BEGIN; DELETE FROM session_devices WHERE session_id IN (" + list +
            "); DELETE FROM sessions WHERE id IN (" + list +
            "); COMMIT; SELECT count(*) FROM sessions WHERE id IN (" + list + ");"), '0', 'benchmark session cleanup');
        },
      });
      return;
    }
    let contract;`],
    ['  if (runtime) await runtime.dispose();\n', `  let runtimeFailure;
  try { await runtime?.dispose(); } catch (error) { runtimeFailure = error; }
`],
    ["  await rm(fixtureDir, { recursive: true, force: true });", `  await rm(fixtureDir, { recursive: true, force: true });
  const filter = ['--filter', 'label=com.docker.compose.project=' + project];
  for (const command of [['ps', '-aq'], ['network', 'ls', '-q'], ['volume', 'ls', '-q']]) {
    assert.equal(execFileSync('docker', [...command, ...filter], { env, encoding: 'utf8' }).trim(), '', 'fixture resources removed');
  }
  console.log('KRATOS_BENCHMARK ' + JSON.stringify({ caseId: 'cleanup', fixtureResourcesRemoved: true }));
  if (runtimeFailure) throw runtimeFailure;`],
  ]);

  if (rustArg) await edit(join(fixture, 'control.mjs'), [
    ['    verifier = spawn(', '    if (!process.env.MAPI_RUST_WHOAMI) {\n    verifier = spawn('],
    ["spawn(join(workerBuild, 'kratos-verifier'),", "spawn(process.env.MAPI_RUST_LOGIN_VERIFIER || join(workerBuild, 'kratos-verifier'),"],
    ["    const dbPort = execFileSync", "    }\n    const dbPort = execFileSync"],
    ["    const modules = await Promise.all(['worker.mjs'", `    const rust = process.env.MAPI_RUST_WHOAMI === 'true' || Boolean(process.env.MAPI_RUST_LOGIN_VERIFIER);
    const modules = rust ? await Promise.all([
      ['worker.mjs', 'ESModule', 'utf8'], ['session.sql', 'Text', 'utf8'], ['whoami.wasm', 'CompiledWasm'],
    ].map(async ([path, type, encoding]) => ({ path, type, contents: await readFile(join(workerBuild, path), encoding) })))
      : await Promise.all(['worker.mjs'`],
    ["    modules.push({ type: 'Text', path: 'identity.schema.txt'", "    if (!rust) {\n    modules.push({ type: 'Text', path: 'identity.schema.txt'"],
    ['    const runtimeOptions =', `    }
    const nid = rust ? execFileSync('docker', [...composeArgs, 'exec', '-T', 'postgres', 'psql', '-U', 'kratos', '-d', 'kratos',
      '-X', '-qAt', '-v', 'ON_ERROR_STOP=1', '-c', 'SELECT id FROM networks ORDER BY created_at ASC LIMIT 1'], { env, encoding: 'utf8' }).trim() : undefined;
    const dummyHash = process.env.MAPI_RUST_LOGIN_VERIFIER ? hash.split('$').map((part, index) => index < 4
      ? part : randomBytes(Buffer.from(part, 'base64').length).toString('base64').replace(/=+$/, '')).join('$') : undefined;
    const runtimeOptions =`],
    ["ADMIN: { name: 'kratos-local-engine', entrypoint: 'KratosAdmin' },", "...(rust ? {} : { ADMIN: { name: 'kratos-local-engine', entrypoint: 'KratosAdmin' } }),"],
    ["{ name: 'kratos-local-engine', compatibilityDate: '2026-11-25', modules,", "{ name: 'kratos-local-engine', compatibilityDate: '2026-11-25', ...(rust ? { compatibilityFlags: ['nodejs_compat'] } : {}), modules,"],
    ["bindings: { KRATOS_PUBLIC_URL: base,", "bindings: { ...(rust ? { KRATOS_NETWORK_ID: nid } : {}), ...(dummyHash ? { KRATOS_DUMMY_HASH: dummyHash } : {}), KRATOS_PUBLIC_URL: base,"],
  ]);

  let launchWorkerd;
  if (browserJourney) {
    const require = createRequire(join(dependencies, '../package.json'));
    const workerd = require('workerd').default;
    const wrapper = join(scratch, 'workerd-with-pid');
    // The PID stays the same across exec. Only the disposable fixture uses this wrapper.
    await writeFile(wrapper, '#!/bin/sh\nset -eu\nprintf "%s\\n" "$$" > "$MAPI_KRATOS_WORKERD_PID_FILE"\nexec "$MAPI_KRATOS_WORKERD_BINARY" "$@"\n', { mode: 0o700 });
    launchWorkerd = { MINIFLARE_WORKERD_PATH: wrapper, MAPI_KRATOS_WORKERD_BINARY: workerd };
    await edit(join(fixture, 'control.mjs'), [
      ['let verifier;', `let verifier;
let startVerifier;
const workerdPidFile = join(fixtureDir, 'workerd.pid');
process.env.MAPI_KRATOS_WORKERD_PID_FILE = workerdPidFile;`],
      ['    if (!process.env.MAPI_RUST_WHOAMI) {\n    verifier = spawn(', '    startVerifier = async () => {\n    verifier = spawn('],
      ['    for (let i = 0; i < 50; i++) {\n      try { if ((await fetch', '    for (let i = 0; i < 500; i++) {\n      try { if ((await fetch'],
      ["      if (i === 49) throw new Error('verifier did not become ready');\n      await new Promise(resolve => setTimeout(resolve, 100));", "      if (i === 499) throw new Error('verifier did not become ready');\n      await new Promise(resolve => setTimeout(resolve, 10));"],
      ['    }\n    }\n    const dbPort = execFileSync', '    }\n    };\n    await startVerifier();\n    const dbPort = execFileSync'],
      ['        browser, base, password, revokeBase, readback, restartRuntime, stockBase, admin, query,', `        browser, base, password, revokeBase, readback, restartRuntime, stockBase, admin, query,
        async restartBoth() {
          await runtime.dispose();
          runtime = undefined;
          assert.ok(verifier.exitCode === null && verifier.signalCode === null, 'verifier is alive before the scheduled restart');
          const stopped = once(verifier, 'exit');
          verifier.kill();
          await stopped;
          await rm(workerdPidFile, { force: true });
          const started = performance.now();
          await Promise.all([startVerifier(), restartRuntime()]);
          return { started, readiness: performance.now() - started };
        },
        async processIds() {
          const workerd = Number((await readFile(workerdPidFile, 'utf8')).trim());
          assert.ok(Number.isSafeInteger(workerd) && workerd > 1 && verifier.pid > 1, 'owned benchmark process IDs');
          return { workerd, verifier: verifier.pid };
        },`],
    ]);
    if (verifierAB) await edit(join(fixture, 'control.mjs'), [
      ['    startVerifier = async () => {', `    const verifierEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
      !['GOGC', 'GOMEMLIMIT', 'GOMAXPROCS', 'GODEBUG', 'VERIFIER_TIMINGS', 'MAPI_VERIFIER_MEMORY_ENV'].includes(key)));
    Object.assign(verifierEnv, JSON.parse(process.env.MAPI_VERIFIER_MEMORY_ENV));
    startVerifier = async () => {`],
      ["env: { ...process.env, VERIFIER_ADDRESS: '127.0.0.1:18473' }", "env: { ...verifierEnv, VERIFIER_ADDRESS: '127.0.0.1:18473' }"],
    ]);
  }

  const candidate = await prepareBuild(build, join(scratch, 'instrumented-build'));
  const baseline = baselineArg ? await prepareBuild(resolve(baselineArg), join(scratch, 'baseline-build')) : undefined;
  if (baseline) {
    assert.notEqual(baseline.pins['kratos.wasm'], candidate.pins['kratos.wasm'], 'cache comparison needs distinct Wasm artifacts');
    for (const name of Object.keys(candidate.pins).filter(name => !['kratos.wasm', 'kratos.memory.txt'].includes(name))) {
      assert.equal(candidate.pins[name], baseline.pins[name], 'non-Wasm input modules must match: ' + name);
    }
  }
  let rust;
  if (rustArg) {
    const instrumentedBuild = resolve(rustArg);
    const pins = {};
    let moduleBytes = 0;
    for (const name of ['worker.mjs', 'whoami.wasm', 'session.sql']) {
      const contents = await readFile(join(instrumentedBuild, name));
      pins[name] = createHash('sha256').update(contents).digest('hex');
      moduleBytes += contents.length;
    }
    rust = { instrumentedBuild, pins, moduleBytes, toolchain: JSON.parse(await readFile(join(instrumentedBuild, 'build.json'), 'utf8')) };
    assert.ok(!rustLogin || rust.toolchain.login === true, 'use a Rust build with the login feature');
  }
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('KRATOS_')
    && !['MAPI_KRATOS_INSPECTOR', 'MAPI_RUST_WHOAMI', 'MAPI_RUST_LOGIN_VERIFIER', 'MAPI_VERIFIER_MEMORY_ENV'].includes(key)));
  write('setup', { source, upstream: ledger.stock['v26.2.0'].sourceCommit, stockImage, postgresImage, node: process.version, platform: process.platform, arch: process.arch, versions, options, moduleBytes: candidate.moduleBytes, buildPins: candidate.pins,
    ...(baseline ? { baseline: { moduleBytes: baseline.moduleBytes, buildPins: baseline.pins } } : {}),
    ...(rust ? { goHostInstrumentation: !profile || cpuOnly ? 'none' : 'memory-only', rust: { moduleBytes: rust.moduleBytes, buildPins: rust.pins, toolchain: rust.toolchain } } : {}),
    ...(verifierAB ? { verifierMemoryProfiles: { default: verifierProfiles.default, [verifierAB]: verifierProfiles[verifierAB] } } : {}),
  });
  let failed = false;
  for (let repetition = 0; repetition < options.repetitions; repetition++) {
    const variants = rust ? ['baseline', 'cached-setup', 'rust']
      : baseline ? ['baseline', 'cached-setup'] : cpuOnly ? ['wasm'] : ['stock', 'wasm'];
    const order = rust ? [...variants.slice(repetition), ...variants.slice(0, repetition)]
      : repetition % 2 === 0 ? variants : variants.toReversed();
    const memoryOrder = verifierAB ? (repetition % 2 === 0 ? ['default', verifierAB] : [verifierAB, 'default']) : [undefined];
    for (const { variant, verifierProfile } of order.flatMap(variant => memoryOrder.map(verifierProfile => ({ variant, verifierProfile })))) {
      const cold = browserJourney || repetition === 0 ? options.cold : 0;
      const worker = { stock: undefined, baseline, rust, 'cached-setup': candidate, wasm: candidate }[variant];
      const arm = { variant, repetition: repetition + 1, ...(verifierProfile ? { verifierProfile } : {}) };
      const result = spawnSync(process.execPath, ['control.mjs'], {
        cwd: fixture,
        env: {
          ...env,
          ...launchWorkerd,
          ...(verifierProfile ? { MAPI_VERIFIER_MEMORY_ENV: JSON.stringify(verifierProfiles[verifierProfile]) } : {}),
          MAPI_KRATOS_BENCHMARK_OPTIONS: JSON.stringify({ ...options, cold }),
          ...(worker && profile ? { MAPI_KRATOS_INSPECTOR: 'true' } : {}),
          ...(worker ? { KRATOS_WORKER_BUILD: worker.instrumentedBuild } : {}),
          ...(variant === 'rust' ? rustLogin ? { MAPI_RUST_LOGIN_VERIFIER: join(baseline.instrumentedBuild, 'kratos-verifier') }
            : { MAPI_RUST_WHOAMI: 'true' } : {}),
        },
        encoding: 'utf8',
        maxBuffer: 16 * 1024 * 1024,
      });
      const cases = (result.stdout ?? '').split('\n').filter(line => line.startsWith('KRATOS_BENCHMARK ')).map(line => JSON.parse(line.slice(17)));
      for (const item of cases) write('case', { ...arm, ...item });
      const ok = result.status === 0 && cases.some(item => item.caseId === 'cleanup')
        && cases.filter(item => item.caseId === (rustLogin ? 'login-stock-parity' : rust ? 'whoami-stock-parity' : 'parity')).length === 1
        && cases.filter(item => item.concurrency).length === (rust ? 1 : options.compareSetup ? 2 : 3) * options.concurrency.length + Number(browserJourney)
        && (!browserJourney || cases.some(item => item.caseId === 'browser-cold' && item.resources.length === cold))
        && (!options.compareSetup || cases.some(item => item.caseId === 'request-isolation'))
        && cases.every(item => !item.failed && !item.missed && !item.warmupFailures
          && (!item.memory || (item.memory.workload.completed === item.memory.workload.scheduled && item.memory.accountedUsed)));
      write('arm', { ...arm, exit: result.status, signal: result.signal, cases: cases.length, ok });
      if (!ok) {
        failed = true;
        // Preserve raw diagnostics only when the caller supplies a private destination.
        if (process.env.MAPI_KRATOS_BENCHMARK_DIAGNOSTICS) {
          const path = join(process.env.MAPI_KRATOS_BENCHMARK_DIAGNOSTICS,
            [repetition + 1, variant, verifierProfile].filter(Boolean).join('-') + '.log');
          await writeFile(path, (result.stdout ?? '') + '\n' + (result.stderr ?? ''), { mode: 0o600, flag: 'wx' });
        }
      }
    }
  }
  if (failed) process.exitCode = 1;
} finally {
  await rm(scratch, { recursive: true, force: true });
}

import assert from 'node:assert/strict';

const sampleIntervalUs = 1000;
const memoryIntervalMs = 25;
const memoryFields = ['usedSize', 'totalSize', 'embedderHeapUsedSize', 'backingStorageSize'];
const knownRoots = new Map([
  ['main.benchmarkRegistry', 'registry'],
  ['main.benchmarkRoutes', 'routes'],
  ['main.benchmarkHandler', 'handler'],
]);

async function connect(inspectorURL, name) {
  assert.equal(inspectorURL.hostname, '127.0.0.1', 'inspector must bind to loopback');
  const discovery = new URL('/json/list', inspectorURL);
  discovery.protocol = 'http:';
  const targets = await (await fetch(discovery)).json();
  const match = targets.find(target => target.id === name || target.id === 'core:user:' + name)
    ?? targets.find(target => target.title === name)
    ?? targets.find(target => target.webSocketDebuggerUrl?.endsWith('/' + name));
  assert.ok(match, 'Worker inspector target is missing');
  const endpoint = new URL(match.webSocketDebuggerUrl);
  assert.equal(endpoint.hostname, '127.0.0.1', 'debugger target must use loopback');
  const socket = new WebSocket(endpoint);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', () => reject(new Error('Cannot open local Worker inspector')), { once: true });
  });
  let nextId = 0;
  const pending = new Map();
  socket.addEventListener('message', event => {
    const { id, error, result } = JSON.parse(event.data);
    const callback = pending.get(id);
    if (callback) {
      pending.delete(id);
      callback(error, result);
    }
  });
  return {
    close() { socket.close(); },
    call(method, params = {}) {
      return new Promise((resolve, reject) => {
        const id = ++nextId;
        const timeout = setTimeout(() => {
          pending.delete(id);
          reject(new Error('Local inspector timeout: ' + method));
        }, 10_000);
        pending.set(id, (error, result) => {
          clearTimeout(timeout);
          if (error) reject(new Error('Local inspector rejected ' + method));
          else resolve(result);
        });
        socket.send(JSON.stringify({ id, method, params }));
      });
    },
  };
}

function cpuSummary(profile, windows, clock) {
  const parents = new Map();
  for (const node of profile.nodes) {
    for (const child of node.children ?? []) parents.set(child, node.id);
  }
  const symbols = new Map(profile.nodes.map(node => [node.id, node.callFrame.functionName]));
  const categories = { registry: 0, routes: 0, handler: 0, idle: 0, gc: 0, unknown: 0 };
  const groups = new Map();
  for (const [id, symbol] of symbols) {
    let group = symbol === '(idle)' ? 'idle' : 'unknown';
    for (let cursor = id; cursor != null; cursor = parents.get(cursor)) {
      if (knownRoots.has(symbols.get(cursor))) {
        group = knownRoots.get(symbols.get(cursor));
        break;
      }
      if (symbols.get(cursor) === '(garbage collector)') group = 'gc';
    }
    groups.set(id, group);
  }
  const unknownLeaves = new Map();
  const correlated = { registry: 0, routes: 0, handler: 0 };
  const clockOffset = {
    minUs: Math.max(clock.startSent - profile.startTime, clock.stopSent - profile.endTime),
    maxUs: Math.min(clock.startAck - profile.startTime, clock.stopAck - profile.endTime),
  };
  const synchronized = clockOffset.minUs <= clockOffset.maxUs && clockOffset.maxUs - clockOffset.minUs <= 10_000;
  const phaseWindows = windows.filter(([, start, end]) => Number.isFinite(start) && end > start);
  let timeUs = profile.startTime;
  for (const [index, id] of (profile.samples ?? []).entries()) {
    timeUs += profile.timeDeltas?.[index];
    const group = groups.get(id) ?? 'unknown';
    categories[group]++;
    if (group === 'unknown') {
      const frame = symbols.get(id);
      const name = frame && /^[a-zA-Z0-9_.<>$:()/ -]{1,112}$/.test(frame) ? frame : '(other)';
      unknownLeaves.set(name, (unknownLeaves.get(name) ?? 0) + 1);
      if (synchronized && frame && !frame.startsWith('(')) {
        // Allow one additional millisecond for Worker phase timestamps.
        const low = (timeUs + clockOffset.minUs) / 1000 - 1;
        const high = (timeUs + clockOffset.maxUs) / 1000 + 1;
        const overlapping = phaseWindows.filter(([, start, end]) => start <= high && end >= low);
        const containing = overlapping.find(([, start, end]) => start <= low && end >= high);
        if (containing && overlapping.every(([phase]) => phase === containing[0])) correlated[containing[0]]++;
      }
    }
  }
  assert.equal(Object.values(categories).reduce((total, count) => total + count, 0),
    profile.samples?.length ?? 0, 'CPU classifier accounts for every sample');
  return {
    categories,
    sampleIntervalUs,
    durationMs: (profile.endTime - profile.startTime) / 1000,
    observedGoRoots: [...knownRoots.keys()].filter(name => [...symbols.values()].includes(name)),
    unknownLeaves: [...unknownLeaves].sort((a, b) => b[1] - a[1]).slice(0, 8),
    temporal: { correlated, synchronized, clockOffsetWidthUs: clockOffset.maxUs - clockOffset.minUs, phaseWindowCount: phaseWindows.length },
  };
}

async function heapUsage(inspector) {
  const stats = await inspector.call('Runtime.getHeapUsage');
  return Object.fromEntries(memoryFields.filter(field => Number.isFinite(stats[field])).map(field => [field, stats[field]]));
}

export async function profileWorker(inspectorURL, memoryProbe) {
  const inspector = await connect(inspectorURL, 'kratos-local-engine');
  await inspector.call('Profiler.enable');
  await inspector.call('Profiler.setSamplingInterval', { interval: sampleIntervalUs });
  async function measureCpu(work) {
    const clock = { startSent: Date.now() * 1000 };
    await inspector.call('Profiler.start');
    clock.startAck = (Date.now() + 1) * 1000;
    let measured;
    let profile;
    try {
      measured = await work();
    } finally {
      clock.stopSent = Date.now() * 1000;
      profile = (await inspector.call('Profiler.stop')).profile;
      clock.stopAck = (Date.now() + 1) * 1000;
    }
    const { phaseWindows = [], ...result } = measured;
    return { result, cpu: cpuSummary(profile, phaseWindows, clock) };
  }
  if (!memoryProbe) return { capture: measureCpu, close() { inspector.close(); } };
  const isolate = await inspector.call('Runtime.getIsolateId');
  const caller = await connect(inspectorURL, 'kratos-local-caller');
  let distinctCaller;
  try {
    distinctCaller = (await caller.call('Runtime.getIsolateId')).id !== isolate.id;
  } finally {
    caller.close();
  }
  const baselineLinear = await memoryProbe('read');
  const baseline = await heapUsage(inspector);
  const linearBytes = 16 * 1024 * 1024;
  let calibration;
  try {
    const allocated = await memoryProbe('wasm');
    const heapWithWasm = await heapUsage(inspector);
    const withBuffer = await memoryProbe('buffer');
    const heapWithBuffer = await heapUsage(inspector);
    assert.equal(allocated.trackedLinearBytes - baselineLinear.trackedLinearBytes, linearBytes, 'Wasm calibration tracked exactly 16 MiB');
    calibration = {
      linearBytes, distinctCaller,
      wasmBackingDeltaBytes: heapWithWasm.backingStorageSize - baseline.backingStorageSize,
      bufferBytes: withBuffer.calibrationBufferBytes,
      bufferBackingDeltaBytes: heapWithBuffer.backingStorageSize - heapWithWasm.backingStorageSize,
      baseline,
    };
    assert.ok(distinctCaller, 'caller and Engine must have distinct V8 isolates');
    assert.ok(Math.abs(calibration.wasmBackingDeltaBytes) < linearBytes / 8, 'Wasm linear memory must be separate from V8 backing storage');
    assert.ok(Math.abs(calibration.bufferBackingDeltaBytes - calibration.bufferBytes) < 64 * 1024, 'V8 backing storage must include the test ArrayBuffer');
  } finally {
    await memoryProbe('release');
  }
  return {
      calibration,
      close() { inspector.close(); },
      async capture(work) {
        const samples = [];
        let sampling = true;
        const take = async () => {
          const start = performance.now();
          const before = await memoryProbe('read');
          const memory = await heapUsage(inspector);
          const after = await memoryProbe('read');
          samples.push({
            time: performance.now(), durationMs: performance.now() - start, memory,
            ...(before.trackedLinearBytes === after.trackedLinearBytes && before.trackedInstances === after.trackedInstances ? {
              trackedLinearBytes: after.trackedLinearBytes, trackedInstances: after.trackedInstances,
            } : {}),
          });
        };
        const { cpu, result } = await measureCpu(work);
        await take();
        const poll = (async () => {
          while (sampling) {
            await new Promise(resolve => setTimeout(resolve, memoryIntervalMs));
            if (sampling) await take();
          }
        })();
        let memoryRun;
        try {
          memoryRun = await work();
        } finally {
          sampling = false;
          await poll;
        }
        await take();
        const largest = (fields, includeLinear = false) => samples.reduce((max, { memory, trackedLinearBytes, trackedInstances }) => {
          if (fields.some(name => !Number.isFinite(memory[name]))) return max;
          if (includeLinear && trackedLinearBytes === undefined) return max;
          const bytes = fields.reduce((sum, name) => sum + memory[name], 0) + (includeLinear ? trackedLinearBytes : 0);
          return !max || bytes > max.bytes ? { bytes, memory, trackedLinearBytes, trackedInstances } : max;
        }, null);
        const largestGapMs = Math.max(0, ...samples.slice(1).map((sample, index) => sample.time - samples[index].time));
        return {
          result,
          cpu,
          memory: {
            sampleCount: samples.length, memoryIntervalMs, largestGapMs,
            stableSamples: samples.filter(sample => sample.trackedLinearBytes !== undefined).length,
            longestSampleMs: Math.max(...samples.map(sample => sample.durationMs)),
            accountedUsed: largest(['usedSize', 'embedderHeapUsedSize', 'backingStorageSize'], true),
            accountedCapacity: largest(['totalSize', 'embedderHeapUsedSize', 'backingStorageSize'], true),
            maxBackingStorage: largest(['backingStorageSize'])?.bytes,
            workload: { scheduled: memoryRun.scheduled, completed: memoryRun.completed, failed: memoryRun.failed, missed: memoryRun.missed },
          },
        };
      },
  };
}

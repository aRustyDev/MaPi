// Local Node process measurements. Run against one verified packed build.
// Execute Go main with isolated SQLite network catalogs and no session cookies.
// This deliberately excludes live identity stores, network calls and password work.
import assert from 'node:assert/strict';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { getEventListeners } from 'node:events';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';

const [directory, count] = process.argv.slice(2);
assert.ok(directory && /^[123]$/.test(count) && process.argv.length === 4,
  'Usage: node profile-execution.mjs BUILD 1|2|3');
const file = name => resolve(directory, name);
const manifest = JSON.parse(await readFile(file('memory-manifest.json'), 'utf8'));
const wasm = await readFile(file('kratos.wasm'));
const image = await readFile(file('kratos.memory.txt'), 'utf8');
const digest = input => createHash('sha256').update(input).digest('hex');
assert.equal(digest(wasm), manifest.packedWasmSha256);
assert.equal(digest(image), manifest.encodedImageSha256);
const source = await readFile(new URL('runtime.mjs', import.meta.url), 'utf8');
assert.equal(await readFile(file('runtime.mjs'), 'utf8'), source);
const marker = "import packedMemory from './kratos.memory.txt';";
assert.equal(source.split(marker).length, 2);
const schema = await readFile(file('identity.schema.txt'), 'utf8');
const module = await WebAssembly.compile(wasm);
await import(pathToFileURL(file('wasm_exec.js')));
const scratch = await mkdtemp(join(tmpdir(), 'kratos-execution-'));
const secret = randomBytes(32).toString('hex');
try {
  await copyFile(file('telemetry.mjs'), join(scratch, 'telemetry.mjs'));
  await writeFile(join(scratch, 'runtime.mjs'), source.replace(marker,
    () => 'const packedMemory = ' + JSON.stringify(image) + ';'));
  const { invokeKratos } = await import(pathToFileURL(join(scratch, 'runtime.mjs')));
  const requests = globalThis.mapiKratosRequests;
  async function run(signal, interruptRead) {
    const db = new DatabaseSync(':memory:');
    const network = randomUUID();
    let reads = 0;
    try {
      db.exec('CREATE TABLE networks(id TEXT PRIMARY KEY,created_at DATETIME NOT NULL,updated_at DATETIME NOT NULL)');
      db.prepare("INSERT INTO networks VALUES (?, '2026-01-01', '2026-01-01')").run(network);
      if (interruptRead) {
        // A view invokes the callback while SQLite evaluates the actual
        // guest SELECT. No timer, synthetic driver error or fake query.
        db.exec('ALTER TABLE networks RENAME TO fixture_networks');
        db.function('fixture_read', interruptRead);
        db.exec('CREATE VIEW networks AS SELECT * FROM fixture_networks WHERE fixture_read() = 1');
      }
      db.exec('PRAGMA query_only=ON');
      const sqlite = {
        sql(raw) {
          const { statement, args, query } = JSON.parse(raw);
          assert.ok(query && /^\s*select\b/i.test(statement) && /\bnetworks\b/i.test(statement));
          const sql = db.prepare(statement);
          sql.setReturnArrays(true);
          const rows = sql.all(...args.map(a => a.kind === 'int' ? BigInt(a.value) : a.value));
          const columns = sql.columns().map(c => c.name);
          assert.equal(rows.length, 1);
          assert.equal(rows[0][columns.indexOf('id')], network);
          reads++;
          return JSON.stringify({columns, rows, types: columns.map(c =>
            ['created_at','updated_at'].includes(c) ? 'datetime' : '')});
        },
        transaction() { throw Error('unexpected transaction'); },
      };
      const result = await invokeKratos({module, signal, sqlite, storage:'sqlite', schema, secret,
        dsn:'sqlite://file:kratos.db?_fk=true', publicURL:'http://127.0.0.1:4433',
        uiURL:'http://127.0.0.1:4455', input:{method:'GET',path:'/sessions/whoami',
          headers:{Accept:['application/json']},body:'',fixture:true}});
      assert.equal(result.status, interruptRead ? 499 : 401);
      assert.ok(reads > 0);
      return {status:result.status, reads};
    } finally {
      db.close();
    }
  }
  // Keep the actual guest and runtime. Hold only the injected database
  // transport. A startup rejection alone must never satisfy this check.
  async function cancelSocket(phase) {
    const controller = new AbortController();
    let started = 0;
    let closed = 0;
    let closedOnAbort = false;
    let writes = 0;
    let reads = 0;
    const interrupt = () => queueMicrotask(() => {
      controller.abort();
      closedOnAbort = closed === 1;
    });
    const dial = (host, port) => {
      assert.equal(host, '127.0.0.1');
      assert.equal(port, 5432);
      started++;
      if (phase === 'read') {
        // Hold the first response to the PostgreSQL startup packet. A zero
        // high-water mark makes pull evidence of an actual pending read.
        let incoming;
        return {opened:Promise.resolve(),
          readable:new ReadableStream({
            start(stream) { incoming = stream; },
            pull() { reads++; interrupt(); },
          }, {highWaterMark:0}),
          writable:new WritableStream({write() { writes++; }}),
          close() { closed++; incoming.error(new Error('fixture read interrupted')); }};
      }
      let rejectOpen;
      const opened = new Promise((_, reject) => { rejectOpen = reject; });
      interrupt();
      return {opened, close() {
        closed++;
        rejectOpen(new Error('fixture dial interrupted'));
      }};
    };
    const interrupted = invokeKratos({module, dial, signal:controller.signal, schema, secret,
      storage:'postgres', dsn:'postgres://fixture:fixture@127.0.0.1:5432/kratos?sslmode=disable',
      publicURL:'http://127.0.0.1:4433', uiURL:'http://127.0.0.1:4455',
      input:{method:'GET',path:'/sessions/whoami', headers:{Accept:['application/json']},body:'',fixture:true}});
    await assert.rejects(interrupted, /Kratos Wasm failed|aborted/);
    assert.equal(started, 1);
    assert.equal(closed, 1);
    assert.equal(closedOnAbort, true);
    assert.equal(getEventListeners(controller.signal, 'abort').length, 0);
    assert.equal(reads, phase === 'read' ? 1 : 0);
    assert.equal(writes > 0, phase === 'read');
    return {phase, started, closed, closedOnAbort, reads, writes};
  }
  const batches = [];
  for (const mode of ['cold','warm','abort-neighbor']) {
    const cancelled = new AbortController();
    const start = performance.now();
    const before = process.cpuUsage();
    const jobs = Array.from({length:Number(count)}, () => run());
    if (mode === 'abort-neighbor') {
      const interrupted = run(cancelled.signal);
      assert.equal(requests.size, jobs.length + 1);
      cancelled.abort();
      jobs.push(assert.rejects(interrupted, {name:'AbortError'}));
    }
    const results = await Promise.allSettled(jobs);
    for (const result of results) if (result.status === 'rejected') throw result.reason;
    const cpu = process.cpuUsage(before);
    assert.equal(requests.size,0);
    batches.push({mode, completed:results.slice(0, Number(count)).map(r=>r.value),
      cancelled:Number(cancelled.signal.aborted), elapsedMs:performance.now()-start,
      processCpuUs:cpu.user+cpu.system, processPeakRssKiB:process.resourceUsage().maxRSS});
  }
  const sqlController = new AbortController();
  let entered = 0;
  const inFlight = run(sqlController.signal, () => {
    entered++;
    sqlController.abort();
    return 1;
  });
  const [attempt, neighbor] = await Promise.allSettled([inFlight, run()]);
  assert.equal(entered, 1);
  assert.equal(sqlController.signal.aborted, true);
  assert.equal(getEventListeners(sqlController.signal, 'abort').length, 0);
  assert.equal(requests.size, 0);
  assert.equal(neighbor.status, 'fulfilled');
  assert.equal(neighbor.value.status, 401);
  // A synchronous SQLite statement may finish after the request is
  // cancelled. Check guest completion separately from engine interruption.
  if (attempt.status === 'rejected') throw attempt.reason;
  assert.equal(attempt.value.status, 499);
  assert.equal(attempt.value.reads, 1);
  const sqlAbort = {entered, guest:attempt.value.status, neighbor:neighbor.value.status,
    listeners:0, outstandingRequests:requests.size, engineInterruptVerified:false};
  const cancellations = [];
  for (const phase of ['open','read']) {
    const [interrupted, neighbor] = await Promise.all([cancelSocket(phase), run()]);
    assert.equal(requests.size, 0);
    cancellations.push({interrupted, neighbor});
  }
  console.log(JSON.stringify({sqlAbort, cancellations, scope:'node-local-network-read',sha256:manifest.packedWasmSha256,
    concurrency:Number(count),batches}));
} finally {
  await rm(scratch, {recursive:true, force:true});
}

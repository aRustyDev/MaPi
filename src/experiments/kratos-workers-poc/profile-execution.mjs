// Local Node process measurements. Run against one verified packed build.
// Execute Go main with isolated SQLite network catalogs and no session cookies.
// This deliberately excludes live identity stores, network calls and password work.
import assert from 'node:assert/strict';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { copyFile, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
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
  async function run(signal) {
    const db = new DatabaseSync(':memory:');
    const network = randomUUID();
    let reads = 0;
    try {
      db.exec('CREATE TABLE networks(id TEXT PRIMARY KEY,created_at DATETIME NOT NULL,updated_at DATETIME NOT NULL)');
      db.prepare("INSERT INTO networks VALUES (?, '2026-01-01', '2026-01-01')").run(network);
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
      assert.equal(result.status, 401);
      assert.ok(reads > 0);
      return {status:result.status, reads};
    } finally {
      db.close();
    }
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
  console.log(JSON.stringify({scope:'node-local-network-read',sha256:manifest.packedWasmSha256,
    concurrency:Number(count),batches}));
} finally {
  await rm(scratch, {recursive:true, force:true});
}

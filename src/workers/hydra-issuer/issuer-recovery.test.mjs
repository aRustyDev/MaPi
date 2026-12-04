import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { setTimeout } from "node:timers/promises";

async function freePort() { const server = createServer().listen(0, "127.0.0.1"); await once(server, "listening"); const port = server.address().port; await new Promise((r) => server.close(r)); return port; }
const dir = await mkdtemp(resolve(tmpdir(), "mapi-issuer-recovery-"));
const envFile = resolve(dir, "empty.env"); await writeFile(envFile, "");
const port = await freePort(), inspector = await freePort();
let server;
function start() {
  server = spawn(process.execPath, [resolve("node_modules/wrangler/bin/wrangler.js"), "dev", "--local", "--config", "src/workers/hydra-issuer/issuer-recovery-test.wrangler.jsonc", "--env-file", envFile, "--ip", "127.0.0.1", "--port", String(port), "--inspector-port", String(inspector), "--persist-to", dir], { stdio: ["ignore", "ignore", "inherit"], env: { ...process.env, WRANGLER_SEND_METRICS: "false", WRANGLER_LOG_PATH: resolve(dir, "wrangler.log") } });
}
async function stop() { if (server && server.exitCode === null) { const done = once(server, "exit"); server.kill("SIGTERM"); await done; } }
async function rpc(name, op, ...args) {
  for (let i = 0; i < 200; i++) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, op, args }), signal: AbortSignal.timeout(240_000) });
      const raw = await response.text();
      assert.equal(response.status, 200, raw);
      return JSON.parse(raw);
    } catch (error) { if (error.cause?.code !== "ECONNREFUSED") throw Error(`${name}/${op}: ${error}`, { cause: error }); await setTimeout(200); }
  }
  throw Error("workerd did not start");
}
function count(rows, state) { return rows.find((row) => row.state === state)?.n ?? 0; }
function jobs(rows, done) { return rows.find((row) => row.done === done)?.n ?? 0; }
const started = Date.now();
try {
  start();
  await rpc("manual", "seed", "manual");
  await rpc("legacy", "seed", "legacy");
  await rpc("crash", "seed", "crash");
  const due = await rpc("automatic", "seed", "automatic");
  assert.equal((await rpc("automatic", "snapshot")).fixture.alarms, 0);
  await stop();
  // Ensure the automatic object's stored alarm is already due at wake-up.
  assert.ok(Date.now() < due, "could not stop before the existing alarm was due");
  await setTimeout(Math.max(0, due + 100 - Date.now()));
  start();
  let manual = await rpc("manual", "snapshot");
  assert.equal(manual.settlementBarrier, "ready");
  assert.equal(manual.cutoff, 67);
  assert.equal(count(manual.states, "denied"), 32);
  assert.equal(count(manual.states, "committed"), 33);
  assert.equal(count(manual.states, "reserved"), 1);
  assert.equal(manual.pendingAllowed, false);
  assert.deepEqual(await rpc("manual", "tokenProbe", "grant-064"), { status: 400, mutations: 0 });
  assert.deepEqual(await rpc("manual", "tokenProbe", "fresh"), { status: 400, mutations: 1 });
  await rpc("manual", "step"); manual = await rpc("manual", "snapshot");
  assert.equal(count(manual.states, "denied"), 64); assert.equal(jobs(manual.jobs, 1), 32);
  await rpc("manual", "step"); manual = await rpc("manual", "snapshot");
  assert.equal(count(manual.states, "denied"), 65); assert.equal(jobs(manual.jobs, 1), 64);
  await rpc("manual", "step"); manual = await rpc("manual", "snapshot");
  assert.equal(jobs(manual.jobs, 1), 66); assert.equal(jobs(manual.jobs, 0), 0);
  assert.equal(count(manual.states, "reserved"), 0); assert.equal(count(manual.states, "cancelled"), 1);
  // Once settled, the cutoff gate has no unresolved receipt; the separately
  // closed grant must still deny admission before any mutation.
  assert.equal(manual.reservedOpen, false); assert.equal(manual.reservedAllowed, true); assert.equal(manual.freshOpen, true);
  assert.deepEqual(await rpc("manual", "tokenProbe", "reserved"), { status: 400, mutations: 0 });
  let legacy = await rpc("legacy", "snapshot");
  assert.equal(legacy.settlementBarrier, "pending");
  assert.equal(count(legacy.states, "reserved"), 1);
  await rpc("legacy", "step"); legacy = await rpc("legacy", "snapshot");
  assert.equal(count(legacy.states, "reserved"), 1); assert.equal(jobs(legacy.jobs, 0), 1);
  assert.equal(legacy.reservedOpen, false); assert.equal(legacy.freshOpen, true);
  let automatic;
  for (let i = 0; i < 150; i++) {
    automatic = await rpc("automatic", "snapshot");
    if (automatic.fixture.alarms > 0 && jobs(automatic.jobs, 1) === 1) break;
    await setTimeout(200);
  }
  assert.ok(automatic.fixture.alarms > 0, "preexisting due alarm did not run");
  assert.equal(jobs(automatic.jobs, 1), 1, "due alarm failed to drain cleanup");
  let crash;
  for (let i = 0; i < 150; i++) {
    crash = await rpc("crash", "snapshot");
    if (crash.fixture.alarms > 0 && jobs(crash.jobs, 1) === 1) break;
    await setTimeout(200);
  }
  assert.ok(crash.fixture.alarms > 0, "restart did not re-arm committed cleanup");
  assert.equal(jobs(crash.jobs, 1), 1, "recovered alarm failed to drain cleanup");
  await stop(); start();
  manual = await rpc("manual", "snapshot");
  assert.equal(count(manual.states, "reserved"), 0); assert.equal(count(manual.states, "cancelled"), 1); assert.equal(jobs(manual.jobs, 0), 0);
  assert.equal(manual.reservedOpen, false); assert.equal(manual.freshOpen, true);
  legacy = await rpc("legacy", "snapshot");
  assert.equal(legacy.settlementBarrier, "pending"); assert.equal(count(legacy.states, "reserved"), 1);
  console.log(`Real Issuer constructor, admission and alarms passed two-restart synthetic recovery checks in ${((Date.now() - started) / 1000).toFixed(1)}s.`);
} finally { await stop(); await rm(dir, { recursive: true, force: true }); }

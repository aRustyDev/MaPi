import { cancellation, grouped, stopChild } from "./harness-lifecycle.mjs";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { createServer } from "node:net";
import { once } from "node:events";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const build = resolve(root, ".mapi/keto-sqlite-do");
const oracle = resolve(build, "keto");
const policy = resolve(build, "source/contrib/rewrites-example/namespaces.keto.ts");
const { signal, release } = cancellation();
const state = mkdtempSync(resolve(tmpdir(), "keto-sqlite-do-"));
const config = resolve(state, "keto.json");
const listeners = ["read", "write", "metrics", "opl"];
const serve = Object.fromEntries(listeners.map((name) => [name, {
  host: "127.0.0.1", port: 0, write_listen_file: pathToFileURL(resolve(state, name)).href,
}]));
writeFileSync(config, JSON.stringify({
  dsn: `sqlite://file:${resolve(state, "oracle.db")}?_fk=true`,
  namespaces: { location: pathToFileURL(policy).href, experimental_strict_mode: false },
  limit: { max_read_depth: 16, max_read_width: 100 },
  serve,
  log: { level: "error" },
}));

const user = (object) => ({ namespace: "User", object });
const tuple = (namespace, object, relation, subject_set) => ({ namespace, object, relation, subject_set });
const alice = tuple("Group", "staff", "members", user("alice"));
const delta = (action, relation_tuple) => ({ action, relation_tuple });
const structure = [
  tuple("File", "design", "parents", { namespace: "Folder", object: "root" }),
  tuple("Folder", "root", "viewers", { namespace: "Group", object: "staff", relation: "members" }),
  tuple("File", "design", "owners", user("bob")),
];
let server;
let worker;
let workerURL;
let diagnostics = "";

async function freePort() {
  const socket = createServer().listen(0, "127.0.0.1");
  await once(socket, "listening");
  const port = socket.address().port;
  await new Promise((done, reject) => socket.close((error) => error ? reject(error) : done()));
  return port;
}

async function startWorker() {
  signal.throwIfAborted();
  const port = await freePort();
  const inspector = await freePort();
  workerURL = `http://127.0.0.1:${port}`;
  const envFile = resolve(state, "empty.env");
  writeFileSync(envFile, "");
  worker = spawn(process.execPath, [resolve(root, "node_modules/wrangler/bin/wrangler.js"), "dev", "--local", "--config", resolve(root, "src/experiments/keto-sqlite-do/wrangler.jsonc"), "--env-file", envFile, "--ip", "127.0.0.1", "--port", String(port), "--inspector-port", String(inspector), "--persist-to", resolve(state, "workerd")], {
    detached: grouped, env: { ...process.env, WRANGLER_LOG_PATH: resolve(state, "wrangler.log"), WRANGLER_SEND_METRICS: "false" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  worker.stdout.on("data", (data) => { diagnostics += data; });
  worker.stderr.on("data", (data) => { diagnostics += data; });
  for (let attempts = 0; attempts < 200; attempts++) {
    signal.throwIfAborted();
    if (worker.exitCode !== null || worker.signalCode !== null) throw new Error(`Worker exited: ${diagnostics}`);
    try { if ((await fetch(`${workerURL}/health`, { signal: AbortSignal.any([signal, AbortSignal.timeout(1000)]) })).ok) return; } catch {}
    await delay(100);
  }
  throw new Error(`Worker did not start: ${diagnostics}`);
}

async function stopWorker() {
  await stopChild(worker);
  worker = undefined;
}

async function start() {
  signal.throwIfAborted();
  for (const name of listeners) rmSync(resolve(state, name), { force: true });
  server = spawn(oracle, ["serve", "--sqa-opt-out", "--config", config], { detached: grouped, stdio: ["ignore", "pipe", "pipe"] });
  server.stdout.on("data", (chunk) => { diagnostics += chunk; });
  server.stderr.on("data", (chunk) => { diagnostics += chunk; });
  for (let attempts = 0; attempts < 200; attempts++) {
    signal.throwIfAborted();
    if (server.exitCode !== null || server.signalCode !== null) throw new Error(`Keto exited: ${diagnostics}`);
    if (["read", "write"].every((name) => existsSync(resolve(state, name)) && readFileSync(resolve(state, name), "utf8").trim())) {
      return Object.fromEntries(["read", "write"].map((name) => [name, `http://${readFileSync(resolve(state, name), "utf8").trim()}`]));
    }
    await delay(50);
  }
  throw new Error(`Keto did not start: ${diagnostics}`);
}

async function stop() {
  await stopChild(server);
  server = undefined;
}

async function request(url, method, body, status, allowed, headers = {}) {
  const response = await fetch(url, {
    method, headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), redirect: "manual",
    signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
  });
  const text = await response.text();
  assert.equal(response.status, status, `${method} ${url}: ${text}`);
  if (allowed !== undefined) assert.equal(JSON.parse(text).allowed, allowed);
  if (status === 204) assert.equal(text, "");
}

const oracleOnly = process.argv.includes("--oracle-only");
try {
  const migration = spawnSync(oracle, ["migrate", "up", "--yes", "--config", config], {
    encoding: "utf8", timeout: 30_000, killSignal: "SIGKILL",
  });
  if (migration.error || migration.status !== 0) throw new Error(`Keto migration failed: ${migration.error || migration.stderr}`);
  let address = await start();
  if (!oracleOnly) await startWorker();
  const candidate = (path, method, body, status, allowed, headers = {}) => request(`${workerURL}${path}`, method, body, status, allowed, { "x-test-graph": "alpha", ...headers });
  const patch = async (deltas, status = 204) => {
    await request(`${address.write}/admin/relation-tuples`, "PATCH", deltas, status);
    if (!oracleOnly) await candidate("/admin/relation-tuples", "PATCH", deltas, status);
  };
  const check = async (who, expected) => {
    const body = tuple("File", "design", "view", user(who));
    if (!oracleOnly) await candidate("/relation-tuples/check/openapi", "POST", body, 200, expected);
    await request(`${address.read}/relation-tuples/check/openapi`, "POST", body, 200, expected);
  };
  const beta = { "x-test-graph": "beta" };
  const batchId = { "idempotency-key": "mixed-grant-revoke" };
  const mixed = [delta("insert", alice), delta("delete", structure[2])];
  const readCandidate = (who, expected, headers) => candidate("/relation-tuples/check/openapi", "POST",
    tuple("File", "design", "view", user(who)), 200, expected, headers);
  if (!oracleOnly) {
    // Unrelated rows must not consume the evaluator's per-check read budget.
    for (let start = 0; start < 25000; start += 500) {
      const unrelated = Array.from({ length: 500 }, (_, i) => delta("insert", tuple("File", `unrelated-${start + i}`, "owners", user("nobody"))));
      await candidate("/admin/relation-tuples", "PATCH", unrelated, 204);
    }
  }
  await patch(structure.map((item) => delta("insert", item)));
  await check("alice", false);
  await check("bob", true);
  await check("outsider", false);
  await patch([delta("insert", alice)]);
  await check("alice", true);
  await patch([delta("delete", alice), delta("invalid", alice)], 400);
  await check("alice", true);
  await patch([delta("delete", alice)]);
  // The candidate must be the very next HTTP operation after its revoke.
  await check("alice", false);
  await check("bob", true);
  if (!oracleOnly) {
    await candidate("/relation-tuples/check/openapi", "POST", tuple("File", "design", "view", user("bob")), 200, false, { "x-test-graph": "beta" });
    const wideGraph = Array.from({ length: 101 }, (_, i) => delta("insert", tuple("File", "wide", "parents", { namespace: "Folder", object: `parent-${i}` })));
    await candidate("/admin/relation-tuples", "PATCH", wideGraph, 204, undefined, { "x-test-graph": "beta" });
    await candidate("/relation-tuples/check/openapi", "POST", tuple("File", "wide", "view", user("alice")), 503, undefined, { "x-test-graph": "beta" });
    await candidate("/admin/relation-tuples", "PATCH", [delta("delete", alice), delta("insert", alice)], 503, undefined, { "x-test-fault": "mutation" });
    await candidate("/relation-tuples/check/openapi", "POST", tuple("File", "design", "view", user("alice")), 200, false);
    await candidate("/relation-tuples/check/openapi", "POST", tuple("File", "design", "view", user("bob")), 503, undefined, { "x-test-fault": "read" });

    await candidate("/admin/relation-tuples", "PATCH", structure.map(item => delta("insert", item)), 204, undefined, beta);
    await candidate("/admin/relation-tuples", "PATCH", mixed, 503, undefined, { ...beta, ...batchId, "x-test-fault": "mutation-after-two" });
    await readCandidate("alice", false, beta);
    await readCandidate("bob", true, beta);
    await candidate("/admin/relation-tuples", "PATCH", mixed, 503, undefined, { ...beta, ...batchId, "x-test-fault": "lost-ack" });
    await readCandidate("bob", false, beta);
    await readCandidate("alice", true, beta);
    await readCandidate("bob", true);
    await readCandidate("alice", false);
    await candidate("/admin/relation-tuples", "PATCH", [], 204, undefined, batchId);
    await candidate("/admin/relation-tuples", "PATCH", [], 409, undefined, { ...beta, ...batchId });
    await candidate("/admin/relation-tuples", "PATCH", [delta("delete", alice)], 204, undefined, beta);
    await readCandidate("alice", false, beta);
  }
  await stop();
  if (!oracleOnly) { await stopWorker(); await startWorker(); }
  address = await start();
  if (!oracleOnly) {
    await candidate("/admin/relation-tuples", "PATCH", mixed, 204, undefined, { ...beta, ...batchId });
    await readCandidate("alice", false, beta);
    await readCandidate("bob", false, beta);
    console.log("Mixed tuple rollback, scoped lost-ack recovery, and replay after restart passed.");
  }
  await check("alice", false);
  await patch([delta("insert", alice)]);
  await check("alice", true);
} finally {
  try {
    const results = await Promise.allSettled([stopWorker(), stop()]);
    for (const result of results) if (result.status === "rejected") throw result.reason;
    rmSync(state, { recursive: true, force: true });
  } finally { release(); }
}
signal.throwIfAborted();
console.log(oracleOnly ? "Native Keto fixture passed, including restart after revoke." : "Native Keto and workerd fixture passed, including the first check after revoke and restart.");

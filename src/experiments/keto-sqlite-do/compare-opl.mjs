import assert from "node:assert/strict";
import { createHash } from "node:crypto";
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
const pinnedDigest = "005bd49c74b5f01c7602ea555406507295176a13950c7a15e16efdd3b51eff26";
const policyBytes = readFileSync(policy);
assert.equal(createHash("sha256").update(policyBytes).digest("hex"), pinnedDigest, "unexpected OPL policy");
assert.equal(readFileSync(resolve(build, "policy.js"), "utf8"), `export default ${JSON.stringify(policyBytes.toString("utf8"))};\n`, "candidate policy differs from oracle");
const state = mkdtempSync(resolve(tmpdir(), "keto-sqlite-do-"));
const config = resolve(state, "keto.json");
// Do not inherit DSN, SERVE_*, NAMESPACES_*, Cloudflare credentials or proxy
// settings: this fixture must target only its own disposable local state.
const childEnv = {
  PATH: process.env.PATH || "/usr/bin:/bin",
  HOME: state,
  TMPDIR: state,
  XDG_CONFIG_HOME: resolve(state, "config"),
  XDG_CACHE_HOME: resolve(state, "cache"),
};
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
const delta = (action, relation_tuple) => ({ action, relation_tuple });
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
  const port = await freePort();
  const inspector = await freePort();
  workerURL = `http://127.0.0.1:${port}`;
  const envFile = resolve(state, "empty.env");
  writeFileSync(envFile, "");
  worker = spawn(process.execPath, [resolve(root, "node_modules/wrangler/bin/wrangler.js"), "dev", "--local", "--config", resolve(root, "src/experiments/keto-sqlite-do/wrangler.jsonc"), "--env-file", envFile, "--ip", "127.0.0.1", "--port", String(port), "--inspector-port", String(inspector), "--persist-to", resolve(state, "workerd")], {
    env: { ...childEnv, WRANGLER_LOG_PATH: resolve(state, "wrangler.log"), WRANGLER_SEND_METRICS: "false" },
    stdio: ["ignore", "pipe", "pipe"],
  });
  worker.stdout.on("data", (data) => { diagnostics += data; });
  worker.stderr.on("data", (data) => { diagnostics += data; });
  for (let attempts = 0; attempts < 200; attempts++) {
    if (worker.exitCode !== null || worker.signalCode !== null) throw new Error(`Worker exited: ${diagnostics}`);
    try { if ((await fetch(`${workerURL}/health`, { signal: AbortSignal.timeout(1000) })).ok) return; } catch {}
    await delay(100);
  }
  throw new Error(`Worker did not start: ${diagnostics}`);
}

// A child may already have exited from a signal. Bound both termination waits
// so a stuck process cannot prevent independent cleanup of the other process.
async function stopChild(child, label) {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  const exited = new Promise((done) => child.once("exit", done));
  child.kill("SIGTERM");
  await Promise.race([exited, delay(5000)]);
  if (child.exitCode !== null || child.signalCode !== null) return;
  child.kill("SIGKILL");
  await Promise.race([exited, delay(5000)]);
  if (child.exitCode === null && child.signalCode === null) throw new Error(`${label} did not exit after SIGKILL`);
}

async function start() {
  for (const name of listeners) rmSync(resolve(state, name), { force: true });
  server = spawn(oracle, ["serve", "--sqa-opt-out", "--config", config], { env: childEnv, stdio: ["ignore", "pipe", "pipe"] });
  server.stdout.on("data", (chunk) => { diagnostics += chunk; });
  server.stderr.on("data", (chunk) => { diagnostics += chunk; });
  for (let attempts = 0; attempts < 200; attempts++) {
    if (server.exitCode !== null || server.signalCode !== null) throw new Error(`Keto exited: ${diagnostics}`);
    if (["read", "write"].every((name) => existsSync(resolve(state, name)) && readFileSync(resolve(state, name), "utf8").trim())) {
      return Object.fromEntries(["read", "write"].map((name) => [name, `http://${readFileSync(resolve(state, name), "utf8").trim()}`]));
    }
    await delay(50);
  }
  throw new Error(`Keto did not start: ${diagnostics}`);
}


async function request(url, method, body, status, allowed, headers = {}) {
  const response = await fetch(url, {
    method, headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body), redirect: "manual",
    signal: AbortSignal.timeout(5000),
  });
  const text = await response.text();
  assert.equal(response.status, status, `${method} ${url}: ${text}`);
  if (allowed !== undefined) assert.equal(JSON.parse(text).allowed, allowed);
  if (status === 204) assert.equal(text, "");
}

try {
  const migration = spawnSync(oracle, ["migrate", "up", "--yes", "--config", config], { env: childEnv, encoding: "utf8", timeout: 30000, killSignal: "SIGKILL" });
  if (migration.error || migration.status !== 0) throw new Error(`Keto migration failed: ${migration.error || migration.stderr}`);
  const address = await start();
  await startWorker();
  const edges = [
    tuple("File", "direct", "viewers", user("alice")),
    tuple("File", "owned", "owners", user("bob")),
    tuple("File", "nested", "parents", { namespace: "Folder", object: "root" }),
    tuple("Folder", "root", "viewers", { namespace: "Group", object: "staff", relation: "members" }),
    tuple("Group", "staff", "members", user("alice")),
    tuple("File", "cycle", "parents", { namespace: "Folder", object: "loop" }),
    tuple("Folder", "loop", "parents", { namespace: "Folder", object: "loop" }),
  ];
  const deltas = edges.map(item => delta("insert", item));
  await request(`${address.write}/admin/relation-tuples`, "PATCH", deltas, 204);
  await request(`${workerURL}/admin/relation-tuples`, "PATCH", deltas, 204, undefined, { "x-test-graph": "alpha" });
  const cases = [
    ["direct viewer", "direct", "view", "alice", true],
    ["direct denial", "direct", "view", "bob", false],
    ["union owner", "owned", "view", "bob", true],
    ["owner edit", "owned", "edit", "bob", true],
    ["viewer cannot edit", "direct", "edit", "alice", false],
    ["nested subject set", "nested", "view", "alice", true],
    ["nested denial", "nested", "view", "bob", false],
  ];
  for (const [name, object, relation, who, expected] of cases) {
    const body = tuple("File", object, relation, user(who));
    try {
      await request(`${address.read}/relation-tuples/check/openapi`, "POST", body, 200, expected);
      await request(`${workerURL}/relation-tuples/check/openapi`, "POST", body, 200, expected, { "x-test-graph": "alpha" });
    } catch (error) { throw new Error(`${name}: ${error.message}`); }
  }
  const cyclic = tuple("File", "cycle", "view", user("alice"));
  for (const [url, headers] of [[`${address.read}/relation-tuples/check/openapi`, {}], [`${workerURL}/relation-tuples/check/openapi`, { "x-test-graph": "alpha" }]]) {
    const response = await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(cyclic), signal: AbortSignal.timeout(5000) });
    const text = await response.text();
    assert.equal(response.status, 200, `cycle: ${text}`);
    assert.equal(JSON.parse(text).allowed, false, `cycle: ${text}`);
    console.log(`Cycle returned HTTP ${response.status} without an allow.`);
  }
  console.log(`Matched ${cases.length} OPL decisions against native Keto and local workerd.`);
} finally {
  try {
    await stopChild(worker, "workerd");
  } finally {
    try {
      await stopChild(server, "Keto");
    } finally {
      rmSync(state, { recursive: true, force: true });
    }
  }
}

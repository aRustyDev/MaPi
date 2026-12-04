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
const variant = process.argv[2];
const digests = { intersection: "7517ce5f1ff66d546640a219b4247bd33e3c7c7a39d502ddaeb562801115df15", union: "86d5a0592a1ba93f24cba2bbea67e4a0639f08958fd599f3c90555c8d4c8ed44" };
assert.ok(Object.hasOwn(digests, variant), "select intersection or union");
const policy = resolve(root, `src/experiments/keto-sqlite-do/policy-fixtures/${variant}.keto.ts`);
const policyBytes = readFileSync(policy);
assert.equal(createHash("sha256").update(policyBytes).digest("hex"), digests[variant]);
const state = mkdtempSync(resolve(tmpdir(), "keto-sqlite-do-"));
const config = resolve(state, "keto.json");
const policyModule = resolve(state, "policy.js");
writeFileSync(policyModule, `export default ${JSON.stringify(policyBytes.toString("utf8"))};\n`);
const workerConfig = resolve(state, "worker.jsonc");
writeFileSync(workerConfig, JSON.stringify({
  name: "mapi-keto-policy-fixture", main: resolve(root, "src/experiments/keto-sqlite-do/scoped-test-worker.js"),
  compatibility_date: "2026-11-18", workers_dev: false,
  alias: { "../../../.mapi/keto-sqlite-do/policy.js": policyModule },
  durable_objects: { bindings: [{ name: "GRAPH", class_name: "KetoGraph" }] },
  migrations: [{ tag: "v1", new_sqlite_classes: ["KetoGraph"] }],
}));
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
  worker = spawn(process.execPath, [resolve(root, "node_modules/wrangler/bin/wrangler.js"), "dev", "--local", "--config", workerConfig, "--env-file", envFile, "--ip", "127.0.0.1", "--port", String(port), "--inspector-port", String(inspector), "--persist-to", resolve(state, "workerd")], {
    env: { ...childEnv, WRANGLER_LOG_PATH: resolve(state, "wrangler.log"), WRANGLER_SEND_METRICS: "false" },
    stdio: ["ignore", "pipe", "pipe"],
    detached: true,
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
  if (!child?.pid) return;
  const group = child === worker;
  const hasExited = () => child.exitCode !== null || child.signalCode !== null;
  function signal(name) {
    try { process.kill(group ? -child.pid : child.pid, name); }
    catch (error) { if (error.code !== "ESRCH") throw error; }
  }
  if (!group && hasExited()) return;
  const exited = hasExited() ? Promise.resolve() : once(child, "exit");
  signal("SIGTERM");
  await Promise.race([exited, delay(5000, undefined, { ref: false })]);
  // Wrangler's CLI or workerd can outlive its Node wrapper.
  if (group || !hasExited()) signal("SIGKILL");
  await Promise.race([exited, delay(5000, undefined, { ref: false })]);
  if (!hasExited()) throw new Error(`${label} did not exit after SIGKILL`);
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
    signal: AbortSignal.timeout(15000),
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
    tuple("File", "design", "owners", user("alice")),
    tuple("File", "design", "viewers", user("alice")),
    tuple("File", "design", "viewers", user("bob")),
  ];
  await request(`${address.write}/admin/relation-tuples`, "PATCH", edges.map(item => delta("insert", item)), 204);
  async function scoped(identity, path, body, status, decision) {
    const response = await fetch(`${workerURL}${path}`, { method: "POST", headers: { "content-type": "application/json", "x-test-identity": identity }, body: JSON.stringify(body), redirect: "manual", signal: AbortSignal.timeout(15000) });
    const text = await response.text();
    assert.equal(response.status, status, `${identity} ${path}: ${text}`);
    if (decision !== undefined) assert.equal(JSON.parse(text).decision, decision);
  }
  await scoped("alpha", "/fixture/seed-policy", {}, 204);
  const target = { tenantId: "tenant-a", projectId: "project-a", action: "read", resourceType: "file", resourceId: "design" };
  for (const [identity, expected] of [["alice", true], ["bob", variant === "union"]]) {
    await request(`${address.read}/relation-tuples/check/openapi`, "POST", tuple("File", "design", "view", user(identity)), 200, expected);
    await scoped(identity === "alice" ? "alpha" : "bob", "/fixture/check", { target }, 200, expected ? "allow" : "deny");
  }
  console.log(`${variant} policy ${digests[variant]} matched native and scoped workerd decisions.`);
} finally {
  try { await stopChild(worker, "workerd"); }
  finally { try { await stopChild(server, "Keto"); } finally { rmSync(state, { recursive: true, force: true }); } }
}

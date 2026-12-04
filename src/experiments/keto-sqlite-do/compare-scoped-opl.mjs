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
  worker = spawn(process.execPath, [resolve(root, "node_modules/wrangler/bin/wrangler.js"), "dev", "--local", "--config", resolve(root, "src/experiments/keto-sqlite-do/scoped-test.wrangler.jsonc"), "--env-file", envFile, "--ip", "127.0.0.1", "--port", String(port), "--inspector-port", String(inspector), "--persist-to", resolve(state, "workerd")], {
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
    tuple("File", "design", "parents", { namespace: "Folder", object: "root" }),
    tuple("Folder", "root", "viewers", { namespace: "Group", object: "staff", relation: "members" }),
    tuple("Group", "staff", "members", user("alice")),
  ];
  const check = tuple("File", "design", "view", user("alice"));
  const patch = (action) => request(`${address.write}/admin/relation-tuples`, "PATCH", edges.map(item => delta(action, item)), 204);
  const target = (tenantId, projectId) => ({ tenantId, projectId, action: "read", resourceType: "file", resourceId: "design" });
  async function scoped(identity, path, body, status, decision) {
    const response = await fetch(`${workerURL}${path}`, {
      method: "POST", headers: { "content-type": "application/json", "x-test-identity": identity },
      body: JSON.stringify(body), redirect: "manual", signal: AbortSignal.timeout(15000),
    });
    const text = await response.text();
    assert.equal(response.status, status, `${identity} ${path}: ${text}`);
    if (decision !== undefined) assert.equal(JSON.parse(text).decision, decision);
  }
  await patch("insert");
  await scoped("alpha", "/fixture/seed-opl", {}, 204);
  await request(`${address.read}/relation-tuples/check/openapi`, "POST", check, 200, true);
  await scoped("alpha", "/fixture/check", { target: target("tenant-a", "project-a") }, 200, "allow");
  // With the same object and subject IDs, another project and tenant have empty
  // graphs. Reset the oracle graph to compare those inputs on identical tuples.
  await patch("delete");
  await request(`${address.read}/relation-tuples/check/openapi`, "POST", check, 200, false);
  await scoped("beta", "/fixture/check", { target: target("tenant-a", "project-b") }, 200, "deny");
  await scoped("gamma", "/fixture/check", { target: target("tenant-b", "project-a") }, 200, "deny");
  await scoped("beta", "/fixture/check", { target: target("tenant-a", "project-a") }, 200, "deny");
  await scoped("alpha", "/fixture/check", { target: target("tenant-a", "project-a") }, 200, "allow");
  // Native Keto treats this unknown namespace as a denial; the adapter rejects
  // unmapped resource types as unavailable before invoking the candidate.
  await request(`${address.read}/relation-tuples/check/openapi`, "POST", { ...check, namespace: "UnknownNamespace" }, 200, false);
  await scoped("alpha", "/fixture/check", { target: { ...target("tenant-a", "project-a"), resourceType: "unknown" } }, 503, "unavailable");
  await scoped("alpha", "/fixture/check", { target: target("tenant-a", "project-a"), fault: true }, 503, "unavailable");
  console.log("Pinned OPL decisions matched the native SQLite oracle through the scoped adapter and workerd graph binding.");
} finally {
  try { await stopChild(worker, "workerd"); }
  finally { try { await stopChild(server, "Keto"); } finally { rmSync(state, { recursive: true, force: true }); } }
}

import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { request as httpRequest } from "node:http";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../../..");
const build = resolve(root, ".mapi/keto-sqlite-do");
const oracle = resolve(build, "keto");
const policy = resolve(build, "source/contrib/rewrites-example/namespaces.keto.ts");
const pinnedDigest = "005bd49c74b5f01c7602ea555406507295176a13950c7a15e16efdd3b51eff26";
const policyBytes = readFileSync(policy);
assert.equal(createHash("sha256").update(policyBytes).digest("hex"), pinnedDigest, "unexpected OPL policy");
assert.equal(readFileSync(resolve(build, "policy.js"), "utf8"), `export default ${JSON.stringify(policyBytes.toString("utf8"))};\n`, "candidate policy differs from oracle");
// Validate all caller-controlled options before creating temporary state.
const relayText = process.env.KETO_QUALIFICATION_RELAY || '';
if (!/^http:\/\/127\.0\.0\.1:[0-9]{1,5}\/?$/.test(relayText)) throw new Error('Relay must be an IPv4 loopback HTTP origin with an explicit port');
const relay = new URL(relayText);
const relayPort = Number(relay.port);
if (!Number.isInteger(relayPort) || relayPort < 1 || relayPort > 65535) throw new Error('Invalid relay port');
const gate = process.env.KETO_QUALIFICATION_GATE;
if (!/^[a-f0-9]{64}$/.test(gate || '')) throw new Error('Missing or invalid relay gate');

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


const user = (object) => ({ namespace: "User", object });
const tuple = (namespace, object, relation, subject_set) => ({ namespace, object, relation, subject_set });
const delta = (action, relation_tuple) => ({ action, relation_tuple });
let server;
let diagnostics = "";

// Never use the global fetch dispatcher or environment proxy for fixture data
// or the gate. Both destinations are fixed numeric loopback addresses.
function localRequest(port, path, method, body, headers = {}) {
  return new Promise((resolveResponse, reject) => {
    const payload = JSON.stringify(body);
    const req = httpRequest({ hostname: '127.0.0.1', port, path, method, agent: false,
      headers: { 'content-type': 'application/json', ...headers }, signal: AbortSignal.timeout(30000) }, response => {
      const chunks = []; let size = 0;
      response.on('data', chunk => {
        size += chunk.length;
        if (size > 65536) response.destroy(new Error('Response exceeds 65536 bytes'));
        else chunks.push(chunk);
      });
      response.on('error', reject);
      response.on('end', () => resolveResponse({ status: response.statusCode, text: Buffer.concat(chunks).toString('utf8') }));
    });
    req.on('error', reject);
    req.end(payload);
  });
}
async function call(method, ...args) {
  const response = await localRequest(relayPort, '/qualification', 'POST', { method, args }, { 'x-fixture-gate': gate });
  if (response.status !== 200) throw new Error(`Relay returned ${response.status}`);
  return JSON.parse(response.text);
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
      return Object.fromEntries(["read", "write"].map((name) => {
        const address = readFileSync(resolve(state, name), "utf8").trim();
        if (!/^127\.0\.0\.1:[0-9]{1,5}$/.test(address)) throw new Error('Invalid native oracle address');
        const port = Number(address.slice(address.lastIndexOf(':') + 1));
        if (port < 1 || port > 65535) throw new Error('Invalid native oracle port');
        return [name, port];
      }));
    }
    await delay(50);
  }
  throw new Error(`Keto did not start: ${diagnostics}`);
}


async function request(port, path, method, body, status, allowed) {
  const response = await localRequest(port, path, method, body);
  assert.equal(response.status, status, `${method} ${path}: ${response.text}`);
  if (allowed !== undefined) assert.equal(JSON.parse(response.text).allowed, allowed);
  if (status === 204) assert.equal(response.text, '');
}

let touched = false, failure;
try {
  writeFileSync(config, JSON.stringify({
    dsn: `sqlite://file:${resolve(state, "oracle.db")}?_fk=true`,
    namespaces: { location: pathToFileURL(policy).href, experimental_strict_mode: false },
    limit: { max_read_depth: 16, max_read_width: 100 },
    serve,
    log: { level: "error" },
  }));
  const migration = spawnSync(oracle, ["migrate", "up", "--yes", "--config", config], { env: childEnv, encoding: "utf8", timeout: 30000, killSignal: "SIGKILL" });
  if (migration.error || migration.status !== 0) throw new Error(`Keto migration failed: ${migration.error || migration.stderr}`);
  const address = await start();

  const edges = [
    tuple("File", "design", "parents", { namespace: "Folder", object: "root" }),
    tuple("Folder", "root", "viewers", { namespace: "Group", object: "staff", relation: "members" }),
    tuple("Group", "staff", "members", user("alice")),
  ];
  const check = tuple("File", "design", "view", user("alice"));
  const patch = (action) => request(address.write, "/admin/relation-tuples", "PATCH", edges.map(item => delta(action, item)), 204);
  touched = true;
  assert.equal(await call("reset"), "ok");
  await patch("insert");
  assert.equal(await call("seed", "opl"), "ok");
  await request(address.read, "/relation-tuples/check/openapi", "POST", check, 200, true);
  assert.equal(await call("check", "alpha", "alpha", "normal"), "allow");
  // With the same object and subject IDs, another project and tenant have empty
  // graphs. Reset the oracle graph to compare those inputs on identical tuples.
  await patch("delete");
  await request(address.read, "/relation-tuples/check/openapi", "POST", check, 200, false);
  assert.equal(await call("check", "beta", "beta", "normal"), "deny");
  assert.equal(await call("check", "gamma", "gamma", "normal"), "deny");
  assert.equal(await call("check", "beta", "alpha", "normal"), "deny");
  assert.equal(await call("check", "alpha", "alpha", "normal"), "allow");
  // Native Keto treats this unknown namespace as a denial; the adapter rejects
  // unmapped resource types as unavailable before invoking the candidate.
  await request(address.read, "/relation-tuples/check/openapi", "POST", { ...check, namespace: "UnknownNamespace" }, 200, false);
  assert.equal(await call("check", "alpha", "alpha", "unknown"), "unavailable");
  assert.equal(await call("check", "alpha", "alpha", "fault"), "unavailable");
  // The same fixed cyclic graph is evaluated by both engines.
  assert.equal(await call("reset"), "ok");
  const cycle = [
    tuple("File", "design", "parents", { namespace: "Folder", object: "loop" }),
    tuple("Folder", "loop", "parents", { namespace: "Folder", object: "loop" }),
  ];
  await request(address.write, "/admin/relation-tuples", "PATCH", cycle.map(item => delta("insert", item)), 204);
  assert.equal(await call("seed", "cycle"), "ok");
  await request(address.read, "/relation-tuples/check/openapi", "POST", check, 200, false);
  assert.equal(await call("check", "alpha", "alpha", "normal"), "deny");
  // Check both sides of the candidate's 100-row per-query budget.
  assert.equal(await call("reset"), "ok");
  assert.equal(await call("seed", "budget100"), "ok");
  assert.equal(await call("check", "alpha", "alpha", "normal"), "deny");
  assert.equal(await call("seed", "budget101"), "ok");
  assert.equal(await call("check", "alpha", "alpha", "normal"), "unavailable");
  assert.equal(await call("reset"), "ok");
  assert.equal(await call("check", "alpha", "alpha", "normal"), "deny");
  console.log("Pinned OPL decisions matched the native SQLite oracle through the scoped adapter and private qualification binding.");
} catch (error) {
  failure = error;
} finally {
  // The reset is best effort even after an ambiguous remote mutation failure.
  // Never mask the original comparison error with cleanup failures.
  if (touched) {
    try { if (await call("reset") !== "ok") throw new Error("Fixture reset returned unavailable"); }
    catch (error) { if (!failure) failure = error; else console.error("Fixture reset failed during cleanup."); }
  }
  try { await stopChild(server, "Keto"); } catch (error) { if (!failure) failure = error; else console.error("Native oracle cleanup failed."); }
  try { rmSync(state, { recursive: true, force: true }); } catch (error) { if (!failure) failure = error; else console.error("Temporary state cleanup failed."); }
}
if (failure) throw failure;

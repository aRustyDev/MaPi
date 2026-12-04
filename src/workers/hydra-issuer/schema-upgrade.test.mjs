import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { setTimeout } from "node:timers/promises";
import { DatabaseSync } from "node:sqlite";

async function freePort() { const server = createServer().listen(0, "127.0.0.1"); await once(server, "listening"); const port = server.address().port; await new Promise((done) => server.close(done)); return port; }
const dir = await mkdtemp(resolve(tmpdir(), "mapi-schema-upgrade-"));
const envFile = resolve(dir, "empty.env"); await writeFile(envFile, "");
const port = await freePort(), inspector = await freePort();
const issuer = "https://issuer.example/oauth/example", redirect = "https://relying-party.example/callback";
const identity = { issuer, projectId: "example", userId: "alice", sessionId: "session-a", routeGeneration: 1 };
let server;
function start() {
  server = spawn(process.execPath, [resolve("node_modules/wrangler/bin/wrangler.js"), "dev", "--local", "--config", "src/workers/hydra-issuer/schema-upgrade-test.wrangler.jsonc", "--env-file", envFile, "--ip", "127.0.0.1", "--port", String(port), "--inspector-port", String(inspector), "--persist-to", dir], { stdio: ["ignore", "ignore", "inherit"], env: { ...process.env, WRANGLER_SEND_METRICS: "false", WRANGLER_LOG_PATH: resolve(dir, "wrangler.log") } });
}
async function stop() { if (server && server.exitCode === null) { const done = once(server, "exit"); server.kill("SIGTERM"); await done; } }
async function rpc(op, ...args) {
  for (let i = 0; i < 150; i++) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op, args }), signal: AbortSignal.timeout(240_000) });
      const raw = await response.text(); assert.equal(response.status, 200, raw); return JSON.parse(raw);
    } catch (error) { if (error.cause?.code !== "ECONNREFUSED") throw Error(`${op}: ${error}`, { cause: error }); await setTimeout(200); }
  }
  throw Error("workerd did not start");
}
async function readPersistedRecovery() {
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  for (const entry of entries) {
    if (!entry.name.endsWith(".sqlite")) continue;
    const db = new DatabaseSync(resolve(entry.parentPath, entry.name), { readOnly: true });
    try {
      if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='mapi_mint_recovery'").get()) continue;
      return {
        cutoff: db.prepare("SELECT cutoff FROM mapi_mint_recovery WHERE id = 1").get().cutoff,
        attempts: db.prepare("SELECT attempt_id, state FROM mapi_mint_attempt ORDER BY attempt_id").all().map((row) => ({ ...row })),
        cleanup: db.prepare("SELECT grant_id, epoch, done FROM mapi_grant_cleanup ORDER BY grant_id, epoch").all().map((row) => ({ ...row })),
      };
    } finally { db.close(); }
  }
  throw Error("persisted issuer database not found");
}

const started = Date.now();
try {
  start(); await rpc("seed");
  const cookies = new Map();
  async function request(method, path, body = "", isPrivate = false, fence) {
    const headers = {};
    if (body) headers["content-type"] = ["application/json"];
    if (cookies.size) headers.cookie = [[...cookies].map(([k, v]) => `${k}=${v}`).join("; ")];
    const result = await rpc("run", { method, path, body, headers, private: isPrivate, fence });
    for (const cookie of result.headers?.["Set-Cookie"] ?? []) { const [k, v] = cookie.split(";", 1)[0].split("=", 2); cookies.set(k, v); }
    return result;
  }
  const keysBefore = await request("GET", "/.well-known/jwks.json");
  assert.equal(keysBefore.status, 200); assert.ok(JSON.parse(keysBefore.body).keys.length);
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const params = new URLSearchParams({ response_type: "code", client_id: "fixture-client", redirect_uri: redirect, scope: "openid offline_access", state: "fixture-state-123", nonce: "fixture-nonce-123", code_challenge: challenge, code_challenge_method: "S256" });
  let result = await request("GET", `/oauth2/auth?${params}`);
  assert.ok([302, 303].includes(result.status), JSON.stringify(result));
  let location = new URL(result.headers.Location[0]);
  const login = location.searchParams.get("login_challenge"); assert.ok(login);
  result = await request("PUT", `/admin/oauth2/auth/requests/login/accept?login_challenge=${encodeURIComponent(login)}`, JSON.stringify({ subject: "alice", remember: false }), true);
  assert.equal(result.status, 200, JSON.stringify(result));
  location = new URL(JSON.parse(result.body).redirect_to);
  result = await request("GET", location.pathname.replace(/^\/oauth\/example/, "") + location.search);
  assert.ok([302, 303].includes(result.status), JSON.stringify(result));
  const consent = new URL(result.headers.Location[0]).searchParams.get("consent_challenge"); assert.ok(consent);
  result = await request("PUT", `/admin/oauth2/auth/requests/consent/accept?consent_challenge=${encodeURIComponent(consent)}`, JSON.stringify({ grant_scope: ["openid", "offline_access"], remember: false }), true);
  assert.equal(result.status, 200, JSON.stringify(result));
  location = new URL(JSON.parse(result.body).redirect_to);
  result = await request("GET", location.pathname.replace(/^\/oauth\/example/, "") + location.search, "", false, identity);
  assert.ok([302, 303].includes(result.status), JSON.stringify(result));
  const code = new URL(result.headers.Location[0]).searchParams.get("code"); assert.ok(code);
  assert.ok(result.boundGrant?.grantId);
  await rpc("downgradeForTest");
  const before = await rpc("snapshot");
  assert.equal(await rpc("guard"), 1);
  assert.deepEqual(before.versions, [1]); assert.deepEqual(before.indexes, []); assert.equal(before.accessTable, false); assert.equal(before.code, 1); assert.equal(before.grants, 1);
  assert.match(await rpc("migrate"), /injected v2 migration failure/);
  assert.deepEqual(await rpc("snapshot"), before, "failed migration must roll back all indexes and preserve grant");
  await stop(); start();
  assert.deepEqual(await rpc("snapshot"), before, "failed migration state must persist across restart");
  await rpc("removeFault"); assert.equal(await rpc("migrate"), "ok");
  const after = await rpc("snapshot");
  assert.equal(await rpc("guard"), 3);
  assert.deepEqual(after.versions, [1, 2, 3]); assert.equal(after.indexes.length, 3); assert.equal(after.accessTable, true); assert.equal(after.accessReceipts, 0); assert.equal(after.code, 1); assert.equal(after.grants, 1);
  await stop(); start();
  assert.deepEqual(await rpc("snapshot"), after, "upgraded schema must persist across restart");

  // Emulate a v2 database with a live authorization code and inject failure
  // after v3 creates its table but before it writes the version marker.
  await rpc("downgradeToV2ForTest");
  const beforeV3 = await rpc("snapshot");
  assert.equal(await rpc("guard"), 2);
  assert.deepEqual(beforeV3.versions, [1, 2]); assert.equal(beforeV3.indexes.length, 3);
  assert.equal(beforeV3.accessTable, false); assert.equal(beforeV3.accessReceipts, null);
  assert.equal(beforeV3.code, 1); assert.equal(beforeV3.grants, 1);
  assert.match(await rpc("migrate"), /injected v3 migration failure/);
  assert.deepEqual(await rpc("snapshot"), beforeV3, "failed v3 marker write must roll back table creation");
  await stop(); start();
  assert.deepEqual(await rpc("snapshot"), beforeV3, "failed v3 migration must remain rolled back after restart");
  await rpc("removeFault"); assert.equal(await rpc("migrate"), "ok");
  const afterV3 = await rpc("snapshot");
  assert.deepEqual(afterV3, after, "v3 retry must restore the full schema without losing grant state");
  await stop(); start();
  assert.deepEqual(await rpc("snapshot"), afterV3, "retried v3 migration must persist after restart");
  const keysAfter = await request("GET", "/.well-known/jwks.json");
  assert.equal(keysAfter.status, 200); assert.deepEqual(JSON.parse(keysAfter.body), JSON.parse(keysBefore.body));
  const token = { method: "POST", path: "/oauth2/token", body: new URLSearchParams({ grant_type: "authorization_code", code, client_id: "fixture-client", redirect_uri: redirect, code_verifier: verifier }).toString(), headers: { "content-type": ["application/x-www-form-urlencoded"] } };
  result = await rpc("orchestrate", token, ["active", "active"]);
  assert.equal(result.status, 200, JSON.stringify(result)); assert.ok(JSON.parse(result.body).refresh_token);
  assert.equal((await rpc("snapshot")).accessReceipts, 1, "post-upgrade mint must persist its access receipt");
  for (const versions of [[], [1, 2, 3, 4], [2], [0, 1, 2, 3]]) {
    await rpc("setVersions", versions);
    const unsupported = await rpc("snapshot");
    assert.match(await rpc("guard"), /unsupported issuer schema version history/);
    assert.deepEqual(await rpc("snapshot"), unsupported, "guard must not mutate an unsupported schema");
  }
  // A future schema must fail at constructor startup before capturing a new
  // recovery cutoff or reconciling any attempts. Inspect the stopped database
  // directly because a failed constructor cannot serve a diagnostic RPC.
  await rpc("setVersions", [1, 2, 3, 4]);
  const recoveryBefore = await rpc("recoverySnapshot");
  await stop(); start();
  let rejected;
  for (let i = 0; i < 150; i++) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op: "guard" }), signal: AbortSignal.timeout(240_000) });
      rejected = { status: response.status, body: await response.text() }; break;
    } catch (error) { if (error.cause?.code !== "ECONNREFUSED") throw error; await setTimeout(200); }
  }
  assert.equal(rejected?.status, 500, JSON.stringify(rejected));
  await stop();
  assert.deepEqual(await readPersistedRecovery(), recoveryBefore, "unsupported schema must fail before recovery writes");
  console.log(`Hydra v1-to-v3 and v2-to-v3 upgrades preserved a live S256 grant and signing keys; injected v2 and v3 migration failures rolled back across restarts; post-upgrade mint recorded its access receipt; future and malformed schema histories were rejected (${((Date.now() - started) / 1000).toFixed(1)}s).`);
} finally { await stop(); await rm(dir, { recursive: true, force: true }); }

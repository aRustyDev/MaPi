import { prepareReference, wireCollision, verifyCollision } from "./h13-wasm-control.mjs";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { constants } from "node:fs";
import { once } from "node:events";
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { setTimeout } from "node:timers/promises";

async function freePort() {
  const server = createServer().listen(0, "127.0.0.1"); await once(server, "listening");
  const value = server.address().port; await new Promise(done => server.close(done)); return value;
}
const root = process.cwd(), dir = await mkdtemp(resolve(tmpdir(), "mapi-access-receipt-hydra-"));
const configDir = resolve(dir, "src/workers/hydra-issuer"), experimentDir = resolve(dir, "src/experiments/hydra-sqlite-do");
const issuer = "https://issuer.example/oauth/example", redirect = "https://relying-party.example/callback";
const identity = { issuer, projectId: "example", userId: "alice", sessionId: "session-a", routeGeneration: 1 };
const issuerWasm = resolve(process.env.MAPI_HYDRA_ISSUER_WASM ?? ".mapi/hydra-issuer/issuer.wasm");
let server;
async function copyFiles(source, target, suffixes) {
  await mkdir(target, { recursive: true });
  for (const entry of await readdir(source, { withFileTypes: true })) {
    if (entry.isFile() && suffixes.some(suffix => entry.name.endsWith(suffix))) {
      await copyFile(resolve(source, entry.name), resolve(target, entry.name), constants.COPYFILE_EXCL);
    }
  }
}
async function run() {
  const automatic = process.env.MAPI_H13_AUTOMATIC === "1";
  const collision = process.env.MAPI_H13_WASM_CONTROL;
  const reference = process.env.MAPI_H13_WASM_REFERENCE;
  if (automatic) assert.ok(reference && collision === "candidate", "automatic requires pinned candidate inputs");
  let wasmHash;
  if (collision && reference) {
    wasmHash = await prepareReference(resolve(reference), dir);
    await copyFile("worker/request-body.js", resolve(dir, "worker/request-body.js"), constants.COPYFILE_EXCL);
    await copyFiles("src/workers/hydra-issuer", configDir, [".js", ".mjs"]);
  } else {
    await Promise.all([
      copyFiles("src/workers/hydra-issuer", configDir, [".js", ".mjs"]),
      copyFiles("src/experiments/hydra-sqlite-do", experimentDir, [".js", ".json"]),
      copyFiles("worker", resolve(dir, "worker"), [".js"]),
    ]);
    await mkdir(resolve(dir, ".mapi/hydra-issuer"), { recursive: true });
    await copyFile(issuerWasm, resolve(dir, ".mapi/hydra-issuer/issuer.wasm"));
    wasmHash = createHash("sha256").update(await readFile(issuerWasm)).digest("hex");
  }
  if (automatic) {
    const { wireAutomatic } = await import("./h13-automatic-recovery.mjs");
    await wireAutomatic(configDir);
  } else if (collision) await wireCollision(configDir, collision);
  const issuerClass = automatic ? "AutomaticIssuer" : collision ? "CollisionIssuer" : "AccessReceiptHydraIssuer";
  const bindings = [{ name: "ISSUER", class_name: issuerClass }];
  if (automatic) bindings.push({ name: "CLEANUP_WATCH", class_name: "CleanupWatch" });
  const config = resolve(configDir, "access-receipt-test.wrangler.jsonc");
  await writeFile(config, JSON.stringify({ name: "mapi-access-receipt-hydra-test", main: automatic ? "h13-automatic-worker.mjs" : collision ? "collision-worker.mjs" : "access-receipt-hydra-worker.mjs",
    compatibility_date: "2026-11-18", workers_dev: false,
    durable_objects: { bindings },
    migrations: [{ tag: "v1", new_sqlite_classes: bindings.map(b => b.class_name) }],
    vars: { MAPI_HYDRA_NEW_ISOLATED_NAMESPACE: "1", HYDRA_SYSTEM_SECRET: "fixture-system-secret-0123456789abcdef", HYDRA_COOKIE_SECRET: "fixture-cookie-secret-0123456789abcdef" },
  }));
  const envFile = resolve(dir, "empty.env"); await writeFile(envFile, "");
  const port = await freePort(), inspector = await freePort();
  const runtimeEnv = automatic ? {
    PATH: process.env.PATH, HOME: dir, TMPDIR: dir, CI: "true", CLOUDFLARE_TELEMETRY_DISABLED: "1",
  } : process.env;
  function start() {
    server = spawn(process.execPath, [resolve(root, "node_modules/wrangler/bin/wrangler.js"), "dev", "--local", "--config", config, "--env-file", envFile, "--ip", "127.0.0.1", "--port", String(port), "--inspector-port", String(inspector), "--persist-to", resolve(dir, "state")],
      { cwd: root, stdio: ["ignore", "ignore", "inherit"], env: { ...runtimeEnv, WRANGLER_SEND_METRICS: "false", WRANGLER_LOG_PATH: resolve(dir, "wrangler.log") } });
  }
  async function stop() {
    if (server && server.exitCode === null && server.signalCode === null) { const done = once(server, "exit"); server.kill("SIGTERM"); await done; }
  }
  async function rpc(op, ...args) {
    for (let i = 0; i < 150; i++) {
      try {
        const response = await fetch(`http://127.0.0.1:${port}/`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op, args }), signal: AbortSignal.timeout(240000) });
        assert.equal(response.status, 200, `${op} returned ${response.status}`);
        return await response.json();
      } catch (error) { if (error.cause?.code !== "ECONNREFUSED") throw error; await setTimeout(200); }
    }
    throw Error("workerd did not start");
  }
  const cookies = new Map();
  async function request(method, path, body = "", isPrivate = false, fence) {
    const headers = {};
    if (body) headers["content-type"] = ["application/json"];
    if (cookies.size) headers.cookie = [[...cookies].map(([k, v]) => `${k}=${v}`).join("; ")];
    const result = await rpc("run", { method, path, headers, body, private: isPrivate, fence });
    for (const cookie of result.headers?.["Set-Cookie"] ?? []) { const [k, v] = cookie.split(";", 1)[0].split("=", 2); cookies.set(k, v); }
    return result;
  }
  async function authorize(subjectIdentity) {
    cookies.clear();
    const verifier = randomBytes(32).toString("base64url");
    const challenge = createHash("sha256").update(verifier).digest("base64url");
    const params = new URLSearchParams({ response_type: "code", client_id: "fixture-client", redirect_uri: redirect, scope: "openid offline_access", state: "fixture-state-123", nonce: "fixture-nonce-123", code_challenge: challenge, code_challenge_method: "S256" });
    let result = await request("GET", `/oauth2/auth?${params}`); assert.ok([302, 303].includes(result.status));
    let url = new URL(result.headers.Location[0]); const login = url.searchParams.get("login_challenge"); assert.ok(login);
    result = await request("PUT", `/admin/oauth2/auth/requests/login/accept?login_challenge=${encodeURIComponent(login)}`, JSON.stringify({ subject: "alice", remember: false }), true); assert.equal(result.status, 200);
    url = new URL(JSON.parse(result.body).redirect_to);
    result = await request("GET", url.pathname.replace(/^\/oauth\/example/, "") + url.search); assert.ok([302, 303].includes(result.status));
    const consent = new URL(result.headers.Location[0]).searchParams.get("consent_challenge"); assert.ok(consent);
    result = await request("PUT", `/admin/oauth2/auth/requests/consent/accept?consent_challenge=${encodeURIComponent(consent)}`, JSON.stringify({ grant_scope: ["openid", "offline_access"], remember: false }), true); assert.equal(result.status, 200);
    url = new URL(JSON.parse(result.body).redirect_to);
    result = await request("GET", url.pathname.replace(/^\/oauth\/example/, "") + url.search, "", false, subjectIdentity); assert.ok([302, 303].includes(result.status));
    const code = new URL(result.headers.Location[0]).searchParams.get("code"); assert.ok(code);
    const body = new URLSearchParams({ grant_type: "authorization_code", code, client_id: "fixture-client", redirect_uri: redirect, code_verifier: verifier }).toString();
    return { method: "POST", path: "/oauth2/token", body, headers: { "content-type": ["application/x-www-form-urlencoded"] } };
  }
  function tokenHash(token) {
    const parts = token.split("."); assert.ok([2, 3].includes(parts.length) && parts.at(-1));
    return createHash("sha384").update(parts.at(-1)).digest("hex");
  }
  function tokens(result) {
    assert.equal(result.status, 200, `expected token response, got ${result.status}`);
    const value = JSON.parse(result.body); assert.ok(value.access_token && value.refresh_token); return value;
  }
  async function verifyLink(value, session, grantId) {
    const hash = tokenHash(value.access_token);
    const state = await rpc("snapshot", hash);
    assert.ok(state.row && state.released, "token must map to its released receipt and persisted Hydra row");
    assert.equal(state.row.request_id, grantId); assert.equal(state.row.grant_id, grantId);
    assert.equal(state.row.state, "released"); assert.equal(state.row.active, 1);
    assert.equal(state.row.client_id, "fixture-client"); assert.equal(state.row.subject, "alice");
    assert.equal(state.released.grantId, grantId); assert.equal(state.released.sessionId, session);
    assert.equal(state.row.attempt_id, state.released.attemptId);
    return { hash, attempt: state.row.attempt_id };
  }
  start(); await rpc("seed");
  if (automatic) {
    const { qualify } = await import("./h13-automatic-recovery.mjs");
    return qualify({ rpc, authorize, identity, tokens, verifyLink, restart: async () => { await stop(); start(); } });
  }
  const codeRequest = await authorize(identity);
  const preflight = await rpc("run", codeRequest, true); assert.equal(preflight.ok, true);
  const beforeFault = await rpc("counts");
  await rpc("linkFault", true);
  const failed = await rpc("orchestrate", codeRequest, ["active", "active"]);
  await rpc("linkFault", false);
  assert.notEqual(failed.status, 200); assert.equal(JSON.parse(failed.body).access_token, undefined);
  assert.deepEqual(await rpc("counts"), beforeFault, "link failure must roll back Hydra and receipt mutations");
  const first = tokens(await rpc("orchestrate", codeRequest, ["active", "active"]));
  const firstLink = await verifyLink(first, identity.sessionId, preflight.grantId);
  const refreshRequest = { ...codeRequest, body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: first.refresh_token, client_id: "fixture-client" }).toString() };
  const refreshed = tokens(await rpc("orchestrate", refreshRequest, ["active", "active"]));
  const refreshLink = await verifyLink(refreshed, identity.sessionId, preflight.grantId);
  assert.notEqual(refreshLink.hash, firstLink.hash); assert.notEqual(refreshLink.attempt, firstLink.attempt);
  const neighbor = { ...identity, sessionId: "session-b" };
  const neighborRequest = await authorize(neighbor), neighborPreflight = await rpc("run", neighborRequest, true);
  assert.equal(neighborPreflight.ok, true); assert.notEqual(neighborPreflight.grantId, preflight.grantId);
  const neighborTokens = tokens(await rpc("orchestrate", neighborRequest, ["active", "active"]));
  const neighborLink = await verifyLink(neighborTokens, neighbor.sessionId, neighborPreflight.grantId);
  await stop(); start();
  assert.ok((await rpc("snapshot", refreshLink.hash)).released, "released link must survive restart");
  assert.ok((await rpc("snapshot", neighborLink.hash)).released, "neighbor link must survive restart");
  assert.equal(await rpc("closeTest", identity), 2);
  assert.equal((await rpc("snapshot", refreshLink.hash)).released, null);
  assert.equal((await rpc("snapshot", neighborLink.hash)).released.grantId, neighborPreflight.grantId);
  if (collision) await verifyCollision({
    mode:collision, rpc, authorize, identity, restart:async () => { await stop(); start(); },
    checkNeighbor:async () => assert.equal((await rpc("snapshot", neighborLink.hash)).released.grantId, neighborPreflight.grantId),
  });
  const pendingIdentity = { ...identity, sessionId: "session-c" };
  const pendingRequest = await authorize(pendingIdentity), pendingPreflight = await rpc("run", pendingRequest, true);
  assert.equal(pendingPreflight.ok, true);
  const pending = rpc("orchestrate", pendingRequest, ["active", "pause"]);
  let entered = false;
  for (let i = 0; i < 200; i++) { if (await rpc("barrierEntered")) { entered = true; break; } await setTimeout(20); }
  assert.equal(entered, true, "post-commit release barrier not reached");
  assert.equal(await rpc("removeCommittedLink", pendingPreflight.grantId), 1);
  await rpc("resume");
  const denied = await pending; assert.notEqual(denied.status, 200);
  assert.equal(JSON.parse(denied.body).access_token, undefined); assert.equal(JSON.parse(denied.body).refresh_token, undefined);
  assert.ok((await rpc("snapshot", neighborLink.hash)).released, "denial must not affect neighboring grant");
  const substitutionIdentity = { ...identity, sessionId: "session-d" };
  const substitutionRequest = await authorize(substitutionIdentity);
  const substitutionPreflight = await rpc("run", substitutionRequest, true); assert.equal(substitutionPreflight.ok, true);
  await rpc("substituteToken");
  const substituted = await rpc("orchestrate", substitutionRequest, ["active", "active"]);
  assert.notEqual(substituted.status, 200);
  assert.equal(JSON.parse(substituted.body).access_token, undefined); assert.equal(JSON.parse(substituted.body).refresh_token, undefined);
  const audit = await rpc("grantAudit", substitutionPreflight.grantId);
  assert.equal(audit.closed, 1); assert.equal(audit.pending, 1);
  assert.deepEqual(audit.attempts, [{ kind: "code", state: "denied" }]);
  assert.ok((await rpc("snapshot", neighborLink.hash)).released, "substitution quarantine must spare neighboring grant");
  console.log(`Real Hydra access linkage passed code, refresh, link-fault rollback, restart, scoped close, missing-link and substituted-token release denial. Wasm SHA-256: ${wasmHash}`);
  await stop();
}

try {
  await run();
} finally {
  if (server && server.exitCode === null && server.signalCode === null) { const done = once(server, "exit"); server.kill("SIGTERM"); await done; }
  await rm(dir, { recursive: true, force: true });
}

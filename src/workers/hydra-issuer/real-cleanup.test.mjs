import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { setTimeout } from "node:timers/promises";

async function freePort() { const s = createServer().listen(0, "127.0.0.1"); await once(s, "listening"); const p = s.address().port; await new Promise((r) => s.close(r)); return p; }
const dir = await mkdtemp(resolve(tmpdir(), "mapi-real-cleanup-"));
const envFile = resolve(dir, "empty.env"); await writeFile(envFile, "");
const port = await freePort(), inspector = await freePort();
const issuer = "https://issuer.example/oauth/example", redirect = "https://relying-party.example/callback";
const a = { issuer, projectId: "example", userId: "alice", sessionId: "session-a", routeGeneration: 1 };
const b = { ...a, sessionId: "session-b" };
let server;
function start() {
  server = spawn(process.execPath, [resolve("node_modules/wrangler/bin/wrangler.js"), "dev", "--local", "--config", "src/workers/hydra-issuer/real-cleanup-test.wrangler.jsonc", "--env-file", envFile, "--ip", "127.0.0.1", "--port", String(port), "--inspector-port", String(inspector), "--persist-to", dir], { stdio: ["ignore", "ignore", "inherit"], env: { ...process.env, WRANGLER_SEND_METRICS: "false", WRANGLER_LOG_PATH: resolve(dir, "wrangler.log") } });
}
async function stop() { if (server && server.exitCode === null) { const done = once(server, "exit"); server.kill("SIGTERM"); await done; } }
async function rpc(op, ...args) {
  for (let i = 0; i < 100; i++) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op, args }), signal: AbortSignal.timeout(op === "seed" ? 240_000 : 120_000) });
      const raw = await response.text();
      let result;
      try { result = JSON.parse(raw); } catch { throw Error(`${op}: non-JSON response: ${raw.slice(0, 200)}`); }
      assert.equal(response.status, 200, JSON.stringify(result));
      return result;
    } catch (e) { if (e.cause?.code !== "ECONNREFUSED") throw Error(`${op} RPC failed: ${e}`, { cause: e }); await setTimeout(200); }
  }
  throw Error("workerd did not start");
}
const started = Date.now();
try {
  start(); await rpc("seed");
  console.log(`Seed completed in ${((Date.now() - started) / 1000).toFixed(1)}s`);
  async function authorize(identity) {
    const cookies = new Map();
    async function request(method, path, body = "", isPrivate = false, fence) {
      const headers = {};
      if (body) headers["content-type"] = ["application/json"];
      if (cookies.size) headers.cookie = [[...cookies].map(([k,v]) => `${k}=${v}`).join("; ")];
      const result = await rpc("run", { method, path, body, headers, private: isPrivate, fence });
      for (const cookie of result.headers?.["Set-Cookie"] ?? []) { const [k,v] = cookie.split(";", 1)[0].split("=", 2); cookies.set(k,v); }
      return result;
    }
    const verifier = randomBytes(32).toString("base64url");
    const challenge = createHash("sha256").update(verifier).digest("base64url");
    const params = new URLSearchParams({ response_type: "code", client_id: "fixture-client", redirect_uri: redirect, scope: "openid offline_access", state: "fixture-state-123", nonce: "fixture-nonce-123", code_challenge: challenge, code_challenge_method: "S256" });
    let result = await request("GET", `/oauth2/auth?${params}`);
    assert.ok([302,303].includes(result.status), JSON.stringify(result));
    let location = new URL(result.headers.Location[0]);
    const login = location.searchParams.get("login_challenge"); assert.ok(login);
    result = await request("PUT", `/admin/oauth2/auth/requests/login/accept?login_challenge=${encodeURIComponent(login)}`, JSON.stringify({ subject: "alice", remember: false }), true);
    assert.equal(result.status, 200, JSON.stringify(result));
    location = new URL(JSON.parse(result.body).redirect_to);
    result = await request("GET", location.pathname.replace(/^\/oauth\/example/, "") + location.search);
    assert.ok([302,303].includes(result.status), JSON.stringify(result));
    const consent = new URL(result.headers.Location[0]).searchParams.get("consent_challenge"); assert.ok(consent);
    result = await request("PUT", `/admin/oauth2/auth/requests/consent/accept?consent_challenge=${encodeURIComponent(consent)}`, JSON.stringify({ grant_scope: ["openid", "offline_access"], remember: false }), true);
    assert.equal(result.status, 200, JSON.stringify(result));
    location = new URL(JSON.parse(result.body).redirect_to);
    result = await request("GET", location.pathname.replace(/^\/oauth\/example/, "") + location.search, "", false, identity);
    assert.ok([302,303].includes(result.status), JSON.stringify(result));
    location = new URL(result.headers.Location[0]);
    assert.equal(location.origin + location.pathname, redirect);
    const code = location.searchParams.get("code"); assert.ok(code);
    assert.equal(result.boundGrant?.sessionId, identity.sessionId);
    return { code, verifier, grantId: result.boundGrant.grantId };
  }
  function tokenRequest(params) { return { method: "POST", path: "/oauth2/token", body: new URLSearchParams(params).toString(), headers: { "content-type": ["application/x-www-form-urlencoded"] } }; }
  async function exchange(auth) {
    const req = tokenRequest({ grant_type: "authorization_code", code: auth.code, client_id: "fixture-client", redirect_uri: redirect, code_verifier: auth.verifier });
    const result = await rpc("orchestrate", req, ["active", "active"]);
    assert.equal(result.status, 200, JSON.stringify(result));
    const tokens = JSON.parse(result.body); assert.ok(tokens.access_token && tokens.refresh_token);
    return tokens;
  }
  const revokedAuth = await authorize(a), revokedTokens = await exchange(revokedAuth);
  const otherAuth = await authorize(b), otherTokens = await exchange(otherAuth);
  const ids = new Set([revokedAuth.grantId, otherAuth.grantId]);
  const accessTokens = new Set([revokedTokens.access_token]);
  const refreshTokens = new Set([revokedTokens.refresh_token]);
  let lastAuth;
  for (let i = 1; i < 128; i++) {
    lastAuth = await authorize(a);
    assert.ok(!ids.has(lastAuth.grantId), "Hydra did not create a distinct grant");
    ids.add(lastAuth.grantId);
    if (i < 127) {
      const tokens = await exchange(lastAuth);
      assert.ok(!accessTokens.has(tokens.access_token) && !refreshTokens.has(tokens.refresh_token), "Hydra returned duplicate tokens");
      accessTokens.add(tokens.access_token); refreshTokens.add(tokens.refresh_token);
    }
    if (i % 8 === 0) console.log(`Issued ${i + 1}/128 session-a grants; exchanged ${accessTokens.size}/127 in ${((Date.now() - started) / 1000).toFixed(1)}s`);
  }
  assert.equal(accessTokens.size, 127); assert.equal(refreshTokens.size, 127);
  let snapshot = await rpc("counts");
  assert.equal(snapshot.sessions["session-a"].grants, 128);
  assert.equal(snapshot.sessions["session-b"].grants, 1);
  assert.equal(snapshot.sessions["session-a"].hydra_oauth2_code, 128);
  assert.equal(snapshot.sessions["session-a"].hydra_oauth2_access, 127);
  assert.equal(snapshot.sessions["session-a"].hydra_oauth2_refresh, 127);
  assert.equal(snapshot.sessions["session-a"].hydra_oauth2_access_active, 127);
  assert.equal(snapshot.sessions["session-a"].hydra_oauth2_refresh_active, 127);
  assert.equal(snapshot.sessions["session-b"].hydra_oauth2_access_active, 1);
  assert.equal(snapshot.sessions["session-b"].hydra_oauth2_refresh_active, 1);
  const neighborBefore = snapshot.sessions["session-b"];
  assert.equal(await rpc("closeWithoutAlarm", a), 2);
  snapshot = await rpc("counts");
  assert.equal(snapshot.sessions["session-a"].closed, 128);
  assert.equal(snapshot.pending, 100); // query deliberately capped at 100
  assert.equal(await rpc("drain", 32), 32);
  assert.equal((await rpc("counts")).done, 32);
  await stop(); start();
  snapshot = await rpc("counts");
  assert.equal(snapshot.done, 32);
  assert.deepEqual(snapshot.sessions["session-b"], neighborBefore);
  for (let i = 0; i < 3; i++) assert.equal(await rpc("drain", 32), 32);
  assert.equal(await rpc("drain", 32), 0);
  snapshot = await rpc("counts");
  assert.equal(snapshot.done, 128); assert.equal(snapshot.pending, 0);
  for (const table of ["hydra_oauth2_code", "hydra_oauth2_pkce", "hydra_oauth2_oidc", "hydra_oauth2_access", "hydra_oauth2_refresh"]) assert.equal(snapshot.sessions["session-a"][table], 0, table);
  assert.equal(snapshot.sessions["session-a"].hydra_oauth2_access_active, 0);
  assert.equal(snapshot.sessions["session-a"].hydra_oauth2_refresh_active, 0);
  assert.deepEqual(snapshot.sessions["session-b"], neighborBefore);
  await stop(); start();
  assert.deepEqual(await rpc("counts"), snapshot);
  const revokedRequest = tokenRequest({ grant_type: "refresh_token", refresh_token: revokedTokens.refresh_token, client_id: "fixture-client" });
  const revoked = await rpc("orchestrate", revokedRequest, ["active", "active"]);
  assert.notEqual(revoked.status, 200); assert.equal(JSON.stringify(revoked).includes("access_token"), false);
  const unusedRequest = tokenRequest({ grant_type: "authorization_code", code: lastAuth.code, client_id: "fixture-client", redirect_uri: redirect, code_verifier: lastAuth.verifier });
  assert.notEqual((await rpc("orchestrate", unusedRequest, ["active", "active"])).status, 200);
  const neighborRequest = tokenRequest({ grant_type: "refresh_token", refresh_token: otherTokens.refresh_token, client_id: "fixture-client" });
  const neighbor = await rpc("orchestrate", neighborRequest, ["active", "active"]);
  assert.equal(neighbor.status, 200, JSON.stringify(neighbor));
  assert.ok(JSON.parse(neighbor.body).refresh_token);
  console.log(`Real Hydra cleanup passed: 128 grants, 127 distinct token pairs, 4 batches, 2 restarts, isolated neighbor (${((Date.now() - started) / 1000).toFixed(1)}s).`);
} finally {
  await stop(); await rm(dir, { recursive: true, force: true });
}

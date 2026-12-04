import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { registrationPostgres, registrationSchema } from "./registration-postgres.mjs";
import { stockCodeGrant } from "./stock-code-grant.mjs";
import { fixedGrantReadback } from "./fixed-grant-readback.mjs";

const { PG_TEST_DSN: dsn, PG_TEST_MODULE: pgPath, HYDRA_TEST_ADMIN: admin, HYDRA_TEST_PUBLIC: origin, HYDRA_TEST_CLIENT_SECRET: secret } = process.env;
assert.equal(new URL(dsn).hostname, "127.0.0.1");
assert.equal(new URL(admin).hostname, "127.0.0.1");
assert.equal(new URL(origin).hostname, "127.0.0.1");
const { default: pg } = await import(pathToFileURL(pgPath));
const pool = new pg.Pool({ connectionString: dsn });
const storage = await mkdtemp(join(tmpdir(), "mapi-hydra-real-grants-"));
let runtime;
async function json(response) { assert(response.ok, `fixture HTTP ${response.status}`); return response.json(); }
async function issueCode() {
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const query = new URLSearchParams({ client_id: "mapi-registration-test", response_type: "code", redirect_uri: "http://127.0.0.1/callback", scope: "openid offline_access", state: "synthetic", code_challenge: challenge, code_challenge_method: "S256" });
  const cookies = new Map();
  async function redirect(url) {
    const response = await fetch(url, { redirect: "manual", headers: { cookie: [...cookies].map(([k,v]) => `${k}=${v}`).join("; ") } });
    for (const line of response.headers.getSetCookie()) { const [pair] = line.split(";"); const i = pair.indexOf("="); cookies.set(pair.slice(0,i), pair.slice(i+1)); }
    assert([302, 303].includes(response.status), `authorization redirect ${response.status}`);
    return new URL(response.headers.get("location"), origin);
  }
  let next = await redirect(`${origin}/oauth2/auth?${query}`);
  const login = next.searchParams.get("login_challenge"); assert(login, "login challenge missing");
  const loginReply = await json(await fetch(`${admin}/admin/oauth2/auth/requests/login/accept?login_challenge=${encodeURIComponent(login)}`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ subject: "synthetic-subject" }) }));
  next = await redirect(loginReply.redirect_to);
  const consent = next.searchParams.get("consent_challenge"); assert(consent, "consent challenge missing");
  const consentReply = await json(await fetch(`${admin}/admin/oauth2/auth/requests/consent/accept?consent_challenge=${encodeURIComponent(consent)}`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ grant_scope: ["openid", "offline_access"] }) }));
  next = await redirect(consentReply.redirect_to);
  const code = next.searchParams.get("code"); assert(code, "code missing");
  return { code, verifier };
}
async function exchange({ code, verifier }) {
  return json(await fetch(`${origin}/oauth2/token`, { method: "POST", headers: { authorization: `Basic ${Buffer.from(`mapi-registration-test:${secret}`).toString("base64")}`, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "authorization_code", code, code_verifier: verifier, redirect_uri: "http://127.0.0.1/callback" }) }));
}
try {
  await pool.query(registrationSchema);
  const first = await issueCode();
  const second = await issueCode();
  const signature = first.code.slice(first.code.indexOf(".") + 1);
  const rows = await pool.query("SELECT nid::text, request_id FROM hydra_oauth2_code WHERE signature=$1", [signature]);
  assert.equal(rows.rowCount, 1);
  const network = rows.rows[0].nid, grantA = rows.rows[0].request_id;
  const fixed = {network,client:'mapi-registration-test',subject:'synthetic-subject'};
  const derive = stockCodeGrant(pool,fixed);
  assert.equal(await derive(signature),grantA);
  const savedExpiry=await pool.query('SELECT expires_at::text AS expiry FROM hydra_oauth2_code WHERE nid=$1 AND signature=$2',[network,signature]);
  assert.equal(savedExpiry.rowCount,1); assert(savedExpiry.rows[0].expiry);
  for (const expiry of [null,'2000-01-01 00:00:00']) {
    await pool.query('UPDATE hydra_oauth2_code SET expires_at=$3 WHERE nid=$1 AND signature=$2',[network,signature,expiry]);
    assert.equal(await derive(signature),null);
  }
  await pool.query('UPDATE hydra_oauth2_code SET expires_at=$3 WHERE nid=$1 AND signature=$2',[network,signature,savedExpiry.rows[0].expiry]);
  assert.equal(await derive(signature),grantA);
  assert.equal(await derive('not-a-real-signature'),null);
  for (const changed of [{client:'foreign-client'},{subject:'foreign-subject'},{network:'11111111-1111-1111-1111-111111111111'}])
    assert.equal(await stockCodeGrant(pool,{...fixed,...changed})(signature),null);
  const secondSignature=second.code.slice(second.code.indexOf('.')+1);
  const secondGrant=await derive(secondSignature);
  assert(secondGrant && secondGrant!==grantA, 'a neighbor is a distinct grant, not the first grant');

  const store = registrationPostgres(pool, network);
  const modules = await Promise.all(["registration-postgres-fixture.mjs", "registration-owner.mjs"].map(async path => ({ path, type: "ESModule", contents: await readFile(new URL(path, import.meta.url), "utf8") })));
  let loseAck = true;
  function start() {
    runtime = new Miniflare(convertV4MiniflareOptions({ host: "127.0.0.1", port: 0, telemetry: { enabled: false }, resourcePersistencePath: storage, workers: [{ name: "real-hydra-registration", compatibilityDate: "2026-11-25", modules, durableObjects: { OWNER: { className: "RegistrationOwner", useSQLite: true } }, serviceBindings: { REGISTRATION_DB: { name: "real-hydra-registration", entrypoint: "DatabaseService" }, PG_NODE: async request => {
      try { const { action, binding, code } = await request.json(); const value = await store[action](binding, code); if (action === "create" && loseAck) return new Response(null, { status: 503 }); return Response.json(value ?? null); } catch { return new Response(null, { status: 503 }); }
    } } }] }));
  }
  async function call(owner, operation, ...args) { const response = await runtime.dispatchFetch("http://localhost/", { method: "POST", body: JSON.stringify({ owner, operation, args }) }); assert.equal(response.status, 200); return response.json(); }
  const a = { provider: "kratos", registration: "registration_a", session: "session_a" };
  start(); await call("a", "reserve", a);
  assert.equal(await call("a", "submit", a, first.code), false); loseAck = false;
  await runtime.dispose(); start(); await call("a", "reconcile");
  assert.equal((await call("a", "state")).state, "linked");
  const firstTokens = await exchange(first), secondTokens = await exchange(second);
  assert.equal(await derive(signature),null, "exchanged code is no longer active");
  assert(firstTokens.access_token && firstTokens.refresh_token && secondTokens.access_token && secondTokens.refresh_token);
  const secondRows = await pool.query("SELECT request_id FROM hydra_oauth2_refresh WHERE signature=$1 AND nid=$2", [secondTokens.refresh_token.slice(secondTokens.refresh_token.indexOf(".") + 1), network]);
  assert.equal(secondRows.rowCount, 1); const grantB = secondRows.rows[0].request_id; assert.notEqual(grantA, grantB); assert.equal(grantB,secondGrant);
  const scope = {network, registration:'registration_a', session:'session_a', grant:grantA, subject:'synthetic-subject', client:'mapi-registration-test'};
  const readback = fixedGrantReadback(pool, scope);
  assert.equal(await readback(), 'linked');
  await pool.query("UPDATE hydra_oauth2_access SET subject='foreign-subject' WHERE nid=$1 AND request_id=$2",[network,grantA]);
  assert.equal(await readback(), 'unavailable');
  await pool.query("UPDATE hydra_oauth2_access SET subject='synthetic-subject' WHERE nid=$1 AND request_id=$2",[network,grantA]);
  assert.equal(await readback(), 'linked');
  for (const changed of [{subject:'foreign-subject'},{client:'foreign-client'},{session:'foreign-session'},{grant:grantB}]) {
    assert.equal(await fixedGrantReadback(pool, {...scope,...changed})(), 'unavailable');
  }
  for (const table of ["hydra_oauth2_access", "hydra_oauth2_refresh"]) {
    const before = await pool.query(`SELECT request_id FROM ${table} WHERE nid=$1 AND request_id = ANY($2)`, [network, [grantA, grantB]]);
    assert.deepEqual(new Set(before.rows.map(r => r.request_id)), new Set([grantA, grantB]));
  }
  await call("a", "close"); await call("a", "reconcile");
  assert.equal((await call("a", "state")).state, "cleaned");
  assert.equal(await readback(), "cleaned");
  for (const table of ["hydra_oauth2_code", "hydra_oauth2_access", "hydra_oauth2_refresh"]) {
    const after = await pool.query(`SELECT request_id FROM ${table} WHERE nid=$1 AND request_id = ANY($2)`, [network, [grantA, grantB]]);
    assert(!after.rows.some(r => r.request_id === grantA));
    assert(after.rows.some(r => r.request_id === grantB));
  }
  async function refresh(token) {
    return fetch(`${origin}/oauth2/token`, { method: "POST", headers: { authorization: `Basic ${Buffer.from(`mapi-registration-test:${secret}`).toString("base64")}`, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: token }) });
  }
  assert.equal((await refresh(firstTokens.refresh_token)).status, 400, "cleaned grant must not refresh");
  const neighbor = await json(await refresh(secondTokens.refresh_token));
  assert(neighbor.access_token && neighbor.refresh_token, "adjacent grant must remain usable");
  console.log("Pinned Hydra real grants passed PostgreSQL registration recovery, exact scoped cleanup, and adjacent refresh.");
} finally { await runtime?.dispose(); await pool.end(); await rm(storage, { recursive: true, force: true }); }

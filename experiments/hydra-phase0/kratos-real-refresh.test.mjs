import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { execFileSync, spawn } from "node:child_process";
import { createServer } from "node:net";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { registrationPostgres, registrationSchema } from "./registration-postgres.mjs";
import { registrationResolverPostgres, releaseBindingSchema } from "./registration-resolver-postgres.mjs";


const { PG_TEST_DSN: dsn, PG_TEST_MODULE: pgPath, HYDRA_TEST_ADMIN: admin, HYDRA_TEST_PUBLIC: origin, HYDRA_TEST_CLIENT_SECRET: secret } = process.env;
assert.equal(new URL(dsn).hostname, "127.0.0.1");
assert.equal(new URL(admin).hostname, "127.0.0.1");
assert.equal(new URL(origin).hostname, "127.0.0.1");
const { default: pg } = await import(pathToFileURL(pgPath));
const pool = new pg.Pool({ connectionString: dsn });
const storage = await mkdtemp(join(tmpdir(), "mapi-hydra-real-grants-"));
let runtime, kratos;
async function json(response) { assert(response.ok, `fixture HTTP ${response.status}`); return response.json(); }
async function issueCode() {
  const verifier = randomBytes(32).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const query = new URLSearchParams({ client_id: "mapi-registration-test", response_type: "code", redirect_uri: "http://127.0.0.1/callback", scope: "openid offline_access", state: "synthetic", code_challenge: challenge, code_challenge_method: "S256" });
  const cookies = new Map();
  async function redirect(url) {
    const target = new URL(url);
    if (target.hostname === "hydra-phase0.invalid") { const local = new URL(origin); target.protocol = local.protocol; target.host = local.host; }
    const response = await fetch(target, { redirect: "manual", headers: { cookie: [...cookies].map(([k,v]) => `${k}=${v}`).join("; ") } });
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
async function port() { const server = createServer(); await new Promise(r => server.listen(0, "127.0.0.1", r)); const n = server.address().port; await new Promise(r => server.close(r)); return n; }
try {
  const binary = process.env.MAPI_KRATOS_BINARY || "/private/tmp/mapi-kratos-stock-v26/kratos";
  assert.equal(createHash("sha256").update(await readFile(binary)).digest("hex"), "d925cc8ecc2237d79c11c37d755ef7861748c6aceff697f6b16e0a00c3b369d4");
  const kratosPublicPort = await port(), kratosAdminPort = await port();
  const publicURL = `http://127.0.0.1:${kratosPublicPort}`, adminURL = `http://127.0.0.1:${kratosAdminPort}`;
  const schema = new URL("../../src/experiments/kratos-workers-poc/identity.schema.json", import.meta.url).pathname;
  const config = { version: "v1.3.0", serve: { public: { host: "127.0.0.1", port: kratosPublicPort, base_url: publicURL + "/" }, admin: { host: "127.0.0.1", port: kratosAdminPort, base_url: adminURL + "/" } }, selfservice: { default_browser_return_url: publicURL + "/welcome", methods: { password: { enabled: true } }, flows: { error: { ui_url: publicURL + "/error" }, login: { ui_url: publicURL + "/login", lifespan: "5m" }, registration: { ui_url: publicURL + "/registration" }, settings: { ui_url: publicURL + "/settings" }, recovery: { ui_url: publicURL + "/recovery" }, verification: { ui_url: publicURL + "/verification" } } }, identity: { default_schema_id: "default", schemas: [{ id: "default", url: "file://" + schema }] }, hashers: { algorithm: "argon2" }, log: { level: "error", leak_sensitive_values: false } };
  const configPath = join(storage, "kratos.json"); await writeFile(configPath, JSON.stringify(config));
  const env = { PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR, DSN: `sqlite://${join(storage, "kratos.sqlite")}?_fk=true`, SECRETS_COOKIE: randomBytes(32).toString("hex"), SECRETS_CIPHER: randomBytes(16).toString("hex") };
  execFileSync(binary, ["migrate", "sql", "-c", configPath, "-e", "--yes"], { env, stdio: "ignore", timeout: 30000 });
  kratos = spawn(binary, ["serve", "-c", configPath, "--dev"], { env, stdio: "ignore" });
  let ready = false;
  for (let i = 0; i < 100; i++) { if (kratos.exitCode !== null) throw Error("Kratos exited"); try { if ((await fetch(publicURL + "/health/ready")).ok) { ready = true; break; } } catch {} await new Promise(r => setTimeout(r, 100)); }
  assert(ready);
  const password = "synthetic-password-72!", email = "member@example.invalid";
  const identity = await json(await fetch(adminURL + "/identities", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ schema_id: "default", traits: { email }, credentials: { password: { config: { password } } } }) }));
  const flow = await json(await fetch(publicURL + "/self-service/login/api"));
  const login = await json(await fetch(publicURL + "/self-service/login?flow=" + flow.id, { method: "POST", headers: { "content-type": "application/json", accept: "application/json" }, body: JSON.stringify({ method: "password", identifier: email, password }) }));
  const first = await issueCode(), second = await issueCode();
  const firstTokens = await exchange(first), neighborTokens = await exchange(second);
  assert(firstTokens.refresh_token && neighborTokens.refresh_token);
  const sig = firstTokens.refresh_token.slice(firstTokens.refresh_token.indexOf(".") + 1);
  const rows = await pool.query("SELECT request_id, nid::text AS nid FROM hydra_oauth2_refresh WHERE signature=$1", [sig]); assert.equal(rows.rowCount, 1);
  const grant = rows.rows[0].request_id, network = rows.rows[0].nid;
  await pool.query(registrationSchema); await pool.query(releaseBindingSchema);
  const registrationDB = registrationPostgres(pool, network), resolverDB = registrationResolverPostgres(pool, network);
  await pool.query("CREATE TABLE mapi_hydra_grant (grant_id TEXT PRIMARY KEY, session_id TEXT NOT NULL)");
  await pool.query("CREATE TABLE mapi_hydra_mint (attempt_id TEXT PRIMARY KEY, grant_id TEXT NOT NULL, outcome TEXT NOT NULL)");
  const buildDir = process.env.MAPI_HYDRA_BUILD;
  assert(buildDir, "MAPI_HYDRA_BUILD required");
  const wasm = await readFile(join(buildDir, "hydra-phase0.wasm"));
  const enginePaths = ["worker.mjs", "runtime.mjs", "session-fence.mjs", "kratos-release-boundary.mjs", "barrier-scope.mjs", "private-hold.mjs", "release-authority.mjs", "wasm_exec.js"];
  const engineModules = await Promise.all(enginePaths.map(async path => ({ type: "ESModule", path, contents: await readFile(join(buildDir, path), "utf8") })));
  const files = [["fixture.mjs", "./kratos-real-refresh-fixture.mjs"], ["session-authority.mjs", "../../src/workers/kratos/session-authority.mjs"], ["telemetry.mjs", "../../src/workers/kratos/telemetry.mjs"], ["registration-owner.mjs", "./registration-owner.mjs"]];
  const modules = await Promise.all(files.map(async ([path, src]) => ({ type: "ESModule", path, contents: await readFile(new URL(src, import.meta.url), "utf8") })));
  let cleanupUnavailable = false;
  function startRuntime() { runtime = new Miniflare(convertV4MiniflareOptions({ host: "127.0.0.1", port: 0, resourcePersistencePath: join(storage, "workerd"), telemetry: { enabled: false }, workers: [
    { name: "release-fixture", compatibilityDate: "2026-11-25", modules, durableObjects: { SESSIONS: { className: "SessionStore", useSQLite: true }, REGISTRATIONS: { className: "RegistrationOwner", useSQLite: true } }, serviceBindings: { HYDRA: { name: "hydra-engine", entrypoint: "HydraPhase0" }, REGISTRATION_DB: { name: "release-fixture", entrypoint: "RegistrationDatabase" }, PG_NODE: async request => {
      try { const { action, args } = await request.json();
        if (action === "cleanup" && cleanupUnavailable) return new Response(null, { status: 503 });
        const operations = { create: registrationDB.create, intent: registrationDB.lookup, cleanup: registrationDB.cleanup, bind: resolverDB.bind, resolve: resolverDB.lookup };
        if (!operations[action]) return new Response(null, { status: 404 });
        return Response.json((await operations[action](...args)) ?? null);
      } catch { return new Response(null, { status: 503 }); }
    }, LEGACY: { name: "hydra-legacy", entrypoint: "HydraPhase0" }, KRATOS: async request => fetch(publicURL + new URL(request.url).pathname, { headers: request.headers }) } },
    { name: "hydra-engine", compatibilityDate: "2026-11-25", modules: [...engineModules, { type: "CompiledWasm", path: "hydra-phase0.wasm", contents: wasm }], hyperdrives: { SPIKE_POSTGRES: dsn }, durableObjects: { SPIKE_FENCES: { className: "HydraSessionFence", useSQLite: true } }, bindings: { SPIKE_ISSUER: "https://hydra-phase0.invalid", SPIKE_SYSTEM_SECRET: process.env.HYDRA_TEST_SYSTEM_SECRET, SPIKE_BARRIERS: "true", SPIKE_BARRIER_SCOPED: "true", SPIKE_BARRIER_SESSION: "kratos_fixture", SPIKE_BARRIER_GRANT: grant, SPIKE_KRATOS_RELEASE: "true" }, serviceBindings: { KRATOS_AUTHORITY: { name: "release-fixture", entrypoint: "AuthorityService" }, KRATOS_GRANT_BINDINGS: { name: "release-fixture", entrypoint: "GrantService" } } },
    { name: "hydra-legacy", compatibilityDate: "2026-11-25", modules: [...engineModules, { type: "CompiledWasm", path: "hydra-phase0.wasm", contents: wasm }], hyperdrives: { SPIKE_POSTGRES: dsn }, durableObjects: { SPIKE_FENCES: { className: "HydraSessionFence", useSQLite: true } }, bindings: { SPIKE_ISSUER: "https://hydra-phase0.invalid", SPIKE_SYSTEM_SECRET: process.env.HYDRA_TEST_SYSTEM_SECRET } },
  ] })); }
  startRuntime();
  for (const responseType of ["token", "code token", "code"]) {
    const blocked = await runtime.dispatchFetch("http://localhost/oauth2/auth?" + new URLSearchParams({ response_type: responseType }));
    assert.equal(blocked.status, 503, `opt-in authorization ${responseType} must be blocked`);
  }
  assert.notEqual((await runtime.dispatchFetch("http://localhost/fixture/legacy-auth")).status, 503, "default-off authorization continues to the handler");
  const post = async (path, value) => runtime.dispatchFetch("http://localhost" + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(value) });
  const setup = await json(await post("/fixture/setup", { credential: login.session_token, code: first.code })); assert.equal(setup.linked, true);
  const barrier = (state) => post("/fixture/barrier", { action: "barrier", session: "kratos_fixture", phase: "after_commit", state }).then(json);
  await barrier("armed");
  const refresh = runtime.dispatchFetch("http://localhost/oauth2/token", { method: "POST", headers: { authorization: `Basic ${Buffer.from(`mapi-registration-test:${secret}`).toString("base64")}`, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: firstTokens.refresh_token }).toString() });
  let held = false; for (let i = 0; i < 150; i++) { if (await barrier("read") === "arrived") { held = true; break; } await new Promise(r => setTimeout(r, 100)); } assert(held, "post-commit barrier not reached");
  assert.equal((await fetch(adminURL + "/sessions/" + encodeURIComponent(login.session.id), { method: "DELETE" })).status, 204);
  cleanupUnavailable = true;
  await barrier("pass");
  const denied = await refresh; assert.equal(denied.status, 400); const denial = await denied.json(); assert.equal(denial.error, "invalid_grant"); assert(!denial.access_token && !denial.refresh_token);
  const pending = await json(await runtime.dispatchFetch("http://localhost/fixture/state"));
  assert.equal(pending.state, "cleanup_pending", "failed cleanup stays durable");
  await runtime.dispose();
  cleanupUnavailable = false;
  startRuntime();
  let cleaned = false;
  for (let i = 0; i < 150; i++) {
    const state = await json(await runtime.dispatchFetch("http://localhost/fixture/state"));
    if (state.state === "cleaned") { cleaned = true; break; }
    await new Promise(r => setTimeout(r, 100));
  }
  assert(cleaned, "durable cleanup did not finish");
  assert.equal((await pool.query("SELECT COUNT(*)::int AS count FROM mapi_kratos_release_binding")).rows[0].count, 0, "cleaned session handle is erased");
  for (const table of ["hydra_oauth2_code", "hydra_oauth2_access", "hydra_oauth2_refresh"]) {
    const result = await pool.query(`SELECT COUNT(*)::int AS count FROM ${table} WHERE nid=$1 AND request_id=$2`, [network, grant]);
    assert.equal(result.rows[0].count, 0, `target ${table} removed`);
  }
  const adjacent = await json(await fetch(`${origin}/oauth2/token`, { method: "POST", headers: { authorization: `Basic ${Buffer.from(`mapi-registration-test:${secret}`).toString("base64")}`, "content-type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: neighborTokens.refresh_token }) })); assert(adjacent.refresh_token);
  console.log("Pinned Hydra workerd held refresh denied after real Kratos revoke; exact durable grant cleanup completed and neighbor survived.");
} finally {
  await runtime?.dispose(); await pool.end();
  if (kratos && kratos.exitCode === null && kratos.signalCode === null) { const exited = new Promise(r => kratos.once("exit", r)); kratos.kill("SIGTERM"); await exited; }
  await rm(storage, { recursive: true, force: true });
}

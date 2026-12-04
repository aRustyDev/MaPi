// Disposable local workerd + Postgres fixture. Supply PG_TEST_MODULE and a
// loopback PG_TEST_DSN; the shell harness creates and destroys the database.
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { registrationPostgres, registrationSchema } from "./registration-postgres.mjs";
const dsn = process.env.PG_TEST_DSN, modulePath = process.env.PG_TEST_MODULE;
assert(dsn && modulePath, "PG_TEST_DSN and PG_TEST_MODULE required");
assert.equal(new URL(dsn).hostname, "127.0.0.1", "Postgres fixture must be loopback");
const { default: pg } = await import(pathToFileURL(modulePath));
const pool = new pg.Pool({ connectionString: dsn });
const network = "00000000-0000-0000-0000-000000000001";
const otherNetwork = "00000000-0000-0000-0000-000000000002";
const store = registrationPostgres(pool, network);
const storage = await mkdtemp(join(tmpdir(), "mapi-registration-pg-"));
let runtime, loseAck = false, unavailable = false;
try {
  for (const table of ["hydra_oauth2_code", "hydra_oauth2_access", "hydra_oauth2_refresh"]) await pool.query(`CREATE TABLE ${table} (nid UUID NOT NULL, signature TEXT NOT NULL, request_id TEXT NOT NULL, PRIMARY KEY(nid, signature))`);
  await pool.query(registrationSchema);
  for (const table of ["hydra_oauth2_code", "hydra_oauth2_access", "hydra_oauth2_refresh"]) {
    await pool.query(`INSERT INTO ${table} VALUES ($1,'sig_a','grant_a'),($1,'sig_b','grant_b'),($2,'sig_a','grant_a')`, [network, otherNetwork]);
  }
  const modules = await Promise.all(["registration-postgres-fixture.mjs", "registration-owner.mjs"].map(async path => ({ path, type: "ESModule", contents: await readFile(new URL(path, import.meta.url), "utf8") })));
  function start() {
    runtime = new Miniflare(convertV4MiniflareOptions({ host: "127.0.0.1", port: 0, telemetry: { enabled: false }, resourcePersistencePath: storage, workers: [{ name: "registration-pg", compatibilityDate: "2026-11-25", modules,
      durableObjects: { OWNER: { className: "RegistrationOwner", useSQLite: true } },
      serviceBindings: { REGISTRATION_DB: { name: "registration-pg", entrypoint: "DatabaseService" }, PG_NODE: async request => {
        if (unavailable) return new Response(null, { status: 503 });
        try { const { action, binding, code } = await request.json();
          const value = await store[action](binding, code);
          if (action === "create" && loseAck) return new Response(null, { status: 503 });
          return Response.json(value ?? null);
        } catch { return new Response(null, { status: 503 }); }
      } } }] }));
  }
  async function call(owner, operation, ...args) {
    const response = await runtime.dispatchFetch("http://localhost/", { method: "POST", body: JSON.stringify({ owner, operation, args }) });
    assert.equal(response.status, 200); return response.json();
  }
  const a = { provider: "kratos", registration: "registration_a", session: "session_a" };
  const b = { provider: "kratos", registration: "registration_b", session: "session_b" };
  start();
  await call("a", "reserve", a); await call("b", "reserve", b);
  loseAck = true; assert.equal(await call("a", "submit", a, "code.sig_a"), false); loseAck = false;
  assert.equal(await call("b", "submit", b, "code.sig_b"), true);
  await assert.rejects(store.create({ ...a, session: "foreign_session" }, "code.sig_a"));
  await assert.rejects(store.create({ ...a, registration: "foreign_registration" }, "code.sig_a"));
  await assert.rejects(store.lookup({ ...a, session: "foreign_session" }));
  await call("a", "close");
  await runtime.dispose(); start();
  unavailable = true; await call("a", "reconcile");
  assert.equal((await call("a", "state")).state, "pending");
  unavailable = false; await call("a", "reconcile");
  assert.equal((await call("a", "state")).state, "cleaned");
  for (const table of ["hydra_oauth2_code", "hydra_oauth2_access", "hydra_oauth2_refresh"]) {
    const rows = await pool.query(`SELECT nid::text, request_id FROM ${table} ORDER BY nid, request_id`);
    assert.deepEqual(rows.rows.map(r => `${r.nid}:${r.request_id}`), [`${network}:grant_b`, `${otherNetwork}:grant_a`]);
  }
  assert.equal((await call("b", "state")).state, "linked");
  assert.equal(await store.cleanup({ ...a, grant: "grant_b" }), false);
  assert.equal(await store.cleanup({ ...a, grant: "grant_a" }), true);
  console.log("Real PostgreSQL registration recovery and exact grant/network cleanup passed.");
} finally { await runtime?.dispose(); await pool.end(); await rm(storage, { recursive: true, force: true }); }

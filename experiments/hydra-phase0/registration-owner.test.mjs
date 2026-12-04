import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";

const storage = await mkdtemp(join(tmpdir(), "mapi-registration-"));
const modules = await Promise.all(["registration-fixture.mjs", "registration-owner.mjs"].map(async path => ({ path, type: "ESModule", contents: await readFile(new URL(path, import.meta.url), "utf8") })));
let runtime;
function start() {
  runtime = new Miniflare(convertV4MiniflareOptions({ host: "127.0.0.1", port: 0, telemetry: { enabled: false }, resourcePersistencePath: storage, workers: [{ name: "registration-fixture", compatibilityDate: "2026-11-25", modules, durableObjects: { OWNER: { className: "RegistrationOwner", useSQLite: true }, DB: { className: "MockDatabase", useSQLite: true } }, serviceBindings: { REGISTRATION_DB: { name: "registration-fixture", entrypoint: "DatabaseService" } } }] }));
}
async function call(owner, operation, ...args) {
  const response = await runtime.dispatchFetch("http://localhost/", { method: "POST", body: JSON.stringify({ owner, operation, args }) });
  assert.equal(response.status, 200, operation);
  return response.json();
}
const a = { provider: "kratos", registration: "registration_a", session: "session_a" };
const b = { provider: "kratos", registration: "registration_b", session: "session_b" };
start();
try {
  assert.equal(await call("a", "reserve", a), true);
  assert.equal(await call("a", "reserve", { ...a, session: "foreign" }), false);
  await call("a", "reconcile");
  assert.equal((await call("a", "state")).state, "pending", "absence remains unresolved");
  await call("a", "configure", { failBefore: true, unavailable: true });
  assert.equal(await call("a", "submit", a, "code_a"), false);
  await call("a", "reconcile");
  assert.equal((await call("a", "state")).state, "pending", "unavailable database remains unresolved");
  await call("a", "configure", { loseAck: true });
  assert.equal(await call("a", "submit", a, "code_a"), false, "lost commit acknowledgment remains unresolved");
  assert.equal(await call("a", "close"), true);
  await call("b", "reserve", b);
  await call("a", "configure", {});
  assert.equal(await call("b", "submit", b, "code_b"), true);
  await runtime.dispose(); start();
  await call("a", "configure", { cleanupUnavailable: true });
  await call("a", "reconcile");
  assert.deepEqual(await call("a", "state"), { registration: "registration_a", session: "session_a", closed: 1, grant_id: "grant_a", state: "cleanup_pending" });
  assert.equal(await call("a", "isCleaned", "grant_b"), false);
  await call("a", "configure", {});
  await call("a", "reconcile");
  assert.equal((await call("a", "state")).state, "cleaned");
  assert.equal(await call("a", "isCleaned", "grant_a"), true);
  assert.equal((await call("b", "state")).state, "linked");
  assert.equal(await call("b", "isCleaned", "grant_b"), false);
  console.log("Registration owner passed lost acknowledgement, restart, exact cleanup, and adjacent grant checks.");
} finally { await runtime.dispose(); await rm(storage, { recursive: true, force: true }); }

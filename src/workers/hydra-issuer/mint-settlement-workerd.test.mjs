import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";

const modules = await Promise.all(["mint-settlement-workerd-worker.mjs", "issuer-fence.js", "mint-recovery-cutoff.js", "mint-settlement-barrier.js"].map(async path => ({ path, type: "ESModule", contents: await readFile(new URL(path, import.meta.url), "utf8") })));
const directory = await mkdtemp(join(tmpdir(), "mapi-mint-settlement-"));
let runtime;
function start() {
  runtime = new Miniflare(convertV4MiniflareOptions({ host: "127.0.0.1", port: 0, telemetry: { enabled: false }, resourcePersistencePath: directory,
    workers: [{ name: "mint-settlement-test", compatibilityDate: "2026-11-18", durableObjects: { TEST: { className: "SettlementTest", useSQLite: true }, LEGACY: { className: "LegacySettlementTest", useSQLite: true } }, modules }] }));
}
async function run(op) {
  const response = await runtime.dispatchFetch("http://localhost/", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ op }) });
  assert.equal(response.status, 200, await response.clone().text());
  return response.json();
}
try {
  start(); await run("seed"); await run("legacy-seed"); await runtime.dispose();
  start(); const before = await run("state"); assert.equal(before.cutoff, 129); assert.equal(before.reserved, 129);
  const stale = run("pausedOldEvent");
  for (let i = 0; i < 100 && !await run("isWaiting"); i++) await new Promise(resolve => setTimeout(resolve, 10));
  assert.equal(await run("isWaiting"), true);
  assert.deepEqual(await run("settle"), { processed: 32, cancelled: 32, denied: 0, cutoff: 129 });
  await run("resume"); assert.equal(await stale, "fenced");
  // Cleanup deletes credentials for this grant and could mask a failed rollback.
  assert.equal((await run("state")).credentials, 0, "stale mint persisted a credential");
  const batches = []; for (;;) { const batch = await run("settle"); batches.push(batch.processed); if (batch.processed < 32) break; }
  assert.deepEqual(batches, [32, 32, 32, 1]);
  assert.equal(await run("cleanup"), 100); assert.equal(await run("cleanup"), 29); assert.equal(await run("cleanup"), 0);
  await run("legacy-drained"); await runtime.dispose();
  start(); const after = await run("state");
  assert.equal(after.reserved, 0); assert.equal(after.cancelled, 129); assert.equal(after.credentials, 0); assert.equal(after.neighbor, true);
  console.log("Mint settlement passed barrier, delayed commit, 129-reservation cleanup and two workerd restarts.");
} finally {
  try { await runtime?.dispose(); }
  finally { await rm(directory, { recursive: true, force: true }); }
}

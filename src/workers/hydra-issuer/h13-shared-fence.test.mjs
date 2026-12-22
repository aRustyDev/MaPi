import assert from "node:assert/strict";
import test from "node:test";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";

test("seven reuses close one persisted grant before a lost or late allow reply", { timeout: 30000 }, async () => {
  const modules = await Promise.all(["h13-shared-fence-worker.mjs", "token-orchestration.js", "issuer-fence.js"]
    .map(async path => ({ path, type: "ESModule", contents: await readFile(new URL(path, import.meta.url), "utf8") })));
  const directory = await mkdtemp(join(tmpdir(), "h13-fence-"));
  const start = () => new Miniflare(convertV4MiniflareOptions({
    host: "127.0.0.1", port: 0, telemetry: { enabled: false }, resourcePersistencePath: directory,
    workers: [{ name: "h13-test", compatibilityDate: "2026-11-18",
      durableObjects: { TEST: { className: "Race", useSQLite: true } }, modules }],
  }));
  let runtime;
  async function probe(scenario, read = false) {
    const result = await runtime.dispatchFetch("http://localhost/", {method: "POST", body: JSON.stringify({scenario, read})});
    assert.equal(result.status, 200, await result.clone().text());
    return result.json();
  }
  const pending = {attempt:"committed", open:true, neighbor:true, pending:0, released:0};
  const closed = {attempt:"denied", open:false, neighbor:true, pending:1, released:0};
  const healthy = {...pending, attempt:"released", released:1};
  try {
    runtime = start();
    assert.deepEqual(await probe("healthy"), {before:pending, after:healthy, statuses:[200], tokenResponses:1});
    for (const [scenario, status] of [["lost", 503], ["late", 400]]) {
      assert.deepEqual(await probe(scenario), {
        before:pending, after:closed, statuses:[status, ...Array(7).fill(400)], tokenResponses:0,
      });
    }
    // Identical authority outage, different admission relative to closure.
    // A pending check cannot be reclassified as a definitive denial.
    for (const [scenario, reuse] of [
      ["overlap", Array(7).fill(503)],
      ["staggered", [503, ...Array(6).fill(400)]],
    ]) {
      assert.deepEqual(await probe(scenario), {
        before:pending, after:closed, statuses:[400, ...reuse], tokenResponses:0,
      });
    }
    // Read back an exact closed grant after every lost acknowledgement.
    // Wrong-scope and unavailable evidence preserve the unresolved replies.
    const readbacks = [["readback-exact", 1], ["readback-foreign", 7], ["readback-unavailable", 7]];
    for (const [scenario, unresolved] of readbacks) {
      assert.deepEqual(await probe(scenario), {
        before:pending, after:closed, reuseChecks:1, lostReplies:7, tokenResponses:0,
        statuses:[400, ...Array(unresolved).fill(503), ...Array(7-unresolved).fill(400)],
      }, scenario);
    }
    await runtime.dispose();
    runtime = start();
    for (const [scenario] of readbacks) {
      assert.deepEqual(await probe(scenario, "replay"), {
        checks:0, invokes:0, statuses:Array(7).fill(400), tokenResponses:0, after:closed,
      }, scenario);
    }
    // Queue seven overlapping callers locally before the durable grant read.
    // A write failure leaves two unresolved replies. A lost acknowledgement
    // leaves one because the next independent read sees the committed fence.
    for (const [scenario, reuseChecks, lostReplies, unresolved] of [
      ["queued", 1, 0, 1],
      ["quarantine-fault", 2, 0, 2],
      ["quarantine-reply-lost", 1, 1, 1],
      ["quarantine-replies-lost", 1, 7, 7],
    ]) {
      assert.deepEqual(await probe(scenario), {
        before:pending, after:closed, reuseChecks, lostReplies, tokenResponses:0,
        statuses:[400, ...Array(unresolved).fill(503), ...Array(7-unresolved).fill(400)],
      });
    }
    await runtime.dispose();
    runtime = start();
    for (const scenario of ["lost","late","overlap","staggered","queued","quarantine-fault","quarantine-reply-lost", "quarantine-replies-lost"]) assert.deepEqual(await probe(scenario, true), closed);
    for (const scenario of ["queued", "quarantine-fault", "quarantine-reply-lost", "quarantine-replies-lost"]) {
      assert.deepEqual(await probe(scenario, "replay"), {
        checks: 0, invokes: 0, statuses: Array(7).fill(400), tokenResponses: 0, after: closed,
      });
    }
    assert.deepEqual(await probe("healthy", true), healthy);
  } finally {
    try { await runtime?.dispose(); } finally { await rm(directory, {recursive:true, force:true}); }
  }
});

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
const files = [
  ["kratos-release-boundary-fixture.mjs", "./kratos-release-boundary-fixture.mjs"],
  ["kratos-release-boundary.mjs", "./kratos-release-boundary.mjs"],
  ["release-authority.mjs", "../../src/workers/kratos/release-authority.mjs"],
  ["session-authority.mjs", "../../src/workers/kratos/session-authority.mjs"],
  ["telemetry.mjs", "../../src/workers/kratos/telemetry.mjs"],
];
const modules = await Promise.all(files.map(async ([path, source]) => ({ path, type: "ESModule", contents: await readFile(new URL(source, import.meta.url), "utf8") })));
const runtime = new Miniflare(convertV4MiniflareOptions({ host: "127.0.0.1", port: 0, telemetry: { enabled: false }, workers: [{ name: "kratos-hydra-release-fixture", compatibilityDate: "2026-11-25", modules, durableObjects: { SESSIONS: { className: "SessionStore", useSQLite: true } } }] }));
try {
  for (const [mode, expected, operations] of [["active", true, ["settle", "lookup", "release"]], ["inactive", false, ["settle", "lookup", "close"]], ["unavailable", false, ["settle", "lookup"]], ["mismatch", false, ["settle", "lookup"]], ["missing", false, ["settle", "lookup"]], ["legacy", false, []]]) {
    const response = await runtime.dispatchFetch("http://localhost/", { method: "POST", body: JSON.stringify({ mode }) });
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.result, expected, mode);
    assert.deepEqual(result.calls.map(call => call[0]), operations, mode);
    if (mode === "inactive") assert.deepEqual(result.calls.at(-1), ["close", "kratos_a", "grant_a"]);
  }
  console.log("Private release boundary passed actual SQLite SessionAuthority active, revoked, unavailable and mapping mismatch cases.");
} finally { await runtime.dispose(); }

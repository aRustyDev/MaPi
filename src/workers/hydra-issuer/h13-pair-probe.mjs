// Run explicitly with a local checkout containing the two reviewed adapters.
// Neither adapter is present on the merged revision. Never substitute a mock
// for a missing adapter or use this diagnostic as a serving-version receipt.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { orchestrateToken } from "./token-orchestration.js";

const [root] = process.argv.slice(2);
assert.ok(root && process.argv.length === 3, "pass a checkout containing the pinned issuer and Session sources");
async function pinned(path, expected) {
  const text = await readFile(join(root, path), "utf8");
  assert.equal(createHash("sha256").update(text).digest("hex"), expected, "unreviewed " + path);
  return text;
}
const issuerSource = await pinned("src/workers/hydra-issuer/worker.js",
  "4d338a51849323e7236cbeb3fd40021de0c3e02387e8ad7350a02c9674da77d8");
const sessionSource = await pinned("worker/hydra-session-authority.js",
  "6b70ff5687ad6c6ea7d25fc9b92e78561c8b0040a97d0940c5cd12550d356b84");
const method = issuerSource.match(/^  async verifyAuthority\(identity\) \{[\s\S]*?^  \}$/m)?.[0];
assert.ok(method);
// Exercise the unmodified adapter logic, including both deadlines, in workerd.
// The two backing stores and RPC transport are synthetic. Return labels only.
const probe = `
import { HydraSessionAuthority } from "./session.js";
class Issuer { ${method} }
export default {
  async fetch(request) {
    const { fault, identity } = await request.json();
    let session = "not_called", owner = 0, registry = 0;
    const env = {
      PROJECT_REGISTRY: { getByName: () => ({ resolve(origin) {
        registry++;
        if (fault === "registry") throw Error("private");
        return { origin, state: fault === "moving" ? "moving" : "active",
          project_id: "project", generation: fault === "stale" ? 2 : 1, object_name: "fixture" };
      } }) },
      NEXTGEN_APPLICATION: { getByName: () => ({ hydraSessionStatus() {
        owner++;
        if (fault === "owner") throw Error("private");
        if (fault === "deadline") return new Promise(() => {});
        if (fault === "malformed") return { private: true };
        return fault === "revoked" ? "inactive" : "active";
      } }) },
    };
    const issuer = new Issuer();
    issuer.env = fault === "missing" ? {} : { HYDRA_SESSION_AUTHORITY: { async verify(value) {
      session = await HydraSessionAuthority.prototype.verify.call({ env }, value);
      if (fault === "lost") throw Error("private");
      if (fault === "issuer-deadline") return new Promise(() => {});
      return session;
    } } };
    const result = await issuer.verifyAuthority(identity);
    return Response.json({ session, owner, registry, result });
  },
};
`;
const runtime = new Miniflare(convertV4MiniflareOptions({
  host: "127.0.0.1", port: 0, telemetry: { enabled: false },
  workers: [{ name: "h13-pair", compatibilityDate: "2026-11-18", modules: [
    { type: "ESModule", path: "probe.js", contents: probe },
    { type: "ESModule", path: "session.js", contents: sessionSource },
  ] }],
}));
const issuer = "https://issuer.example.test/oauth/project";
const grant = { issuer, grantId: "g", clientId: "client", userId: "user", subject: "user",
  projectId: "project", sessionId: "session", routeGeneration: 1, epoch: 1 };
const request = { method: "POST", path: "/oauth2/token", headers: {}, body: "grant_type=refresh_token" };
async function run(fault, phase, expected) {
  const calls = [], events = [];
  let released = 0, denied = 0, quarantined = 0, reserved = 0;
  const response = await orchestrateToken({ issuer, request }, {
    preflight: () => ({ ...grant, ok: true, inactive: phase === "reuse", grantType: "refresh_token" }),
    lookupGrant: () => grant,
    observeAuthority: event => events.push(event),
    async verify(identity) {
      const selected = phase === "post_commit" && calls.length === 0 ? "healthy" : fault;
      const reply = await runtime.dispatchFetch("http://localhost/", {
        method: "POST", body: JSON.stringify({ identity, fault: selected }),
      });
      const trace = await reply.json();
      calls.push(trace);
      return trace.result;
    },
    attemptId: () => "attempt",
    reserve() { reserved++; return true; },
    invoke: () => ({ status: 200, body: '{"access_token":"fixture"}' }),
    attemptStatus: () => ({ grant_id: "g", epoch: 1, state: "committed" }),
    responseDigest: () => "a".repeat(96),
    deny() { denied++; },
    quarantineGrant() { quarantined++; return fault !== "quarantine"; },
    release() { released++; return "released"; },
  });
  const [session, result, registry, owner, status] = expected;
  assert.equal(calls.length, phase === "post_commit" ? 2 : 1);
  assert.deepEqual(calls.at(-1), { session, result, registry, owner });
  assert.deepEqual(events, calls.map(({ result: outcome }, i) =>
    ({ phase: phase === "post_commit" && !i ? "initial" : phase, outcome })));
  assert.equal(response.status, status);
  assert.equal(reserved, Number(phase === "post_commit"));
  assert.equal(released, Number(status === 200));
  assert.equal(denied, Number(phase === "post_commit" && status !== 200));
  assert.equal(quarantined, Number(status !== 200 && (phase !== "initial" || result === "inactive")));
  if (status === 200) {
    assert.deepEqual(JSON.parse(response.body), { access_token: "fixture" });
  } else {
    assert.deepEqual(response.headers["Cache-Control"], ["no-store"]);
    assert.deepEqual(JSON.parse(response.body), { error: status === 400 ? "invalid_grant" : "temporarily_unavailable" });
  }
  console.log(JSON.stringify({ fault, phase, status, ...calls.at(-1), released, denied, quarantined }));
}
try {
  await run("healthy", "post_commit", ["active", "active", 1, 1, 200]);
  for (const phase of ["initial", "post_commit", "reuse"]) {
    await run("missing", phase, ["not_called", "unavailable", 0, 0, 503]);
    for (const fault of ["moving", "registry"]) await run(fault, phase, ["unavailable", "unavailable", 1, 0, 503]);
    for (const fault of ["owner", "malformed"]) await run(fault, phase, ["unavailable", "unavailable", 1, 1, 503]);
    await run("stale", phase, ["inactive", "inactive", 1, 0, 400]);
    await run("revoked", phase, ["inactive", "inactive", 1, 1, 400]);
    await run("lost", phase, ["active", "unavailable", 1, 1, 503]);
  }
  await run("deadline", "post_commit", ["unavailable", "unavailable", 1, 1, 503]);
  await run("issuer-deadline", "post_commit", ["active", "unavailable", 1, 1, 503]);
  await run("healthy", "reuse", ["active", "active", 1, 1, 400]);
  await run("quarantine", "reuse", ["active", "active", 1, 1, 503]);
} finally {
  await runtime.dispose();
}

import assert from "node:assert/strict";
import test from "node:test";
import { orchestrateToken } from "./token-orchestration.js";

// A controlled Session schedule against the actual issuer orchestration.
// The backing transaction and Session transport are deterministic fakes.
const issuer = "https://issuer.example.test";
const grant = {
  issuer, grantId: "g", clientId: "client", userId: "user", subject: "user",
  projectId: "project", sessionId: "session", routeGeneration: 1, epoch: 1,
};
const request = { method: "POST", path: "/oauth2/token", headers: {}, body: "grant_type=refresh_token" };
const token = { status: 200, body: JSON.stringify({ access_token: "fixture" }) };

async function schedule(inactiveChecks) {
  const committed = Promise.withResolvers();
  const waiting = Promise.withResolvers();
  const calls = { reserved: 0, committed: 0, denied: 0, released: 0, quarantined: 0 };
  let queued = 0;
  const run = (inactive, initial) => {
    let reads = 0;
    return orchestrateToken({ issuer, request }, {
      preflight: () => ({ ...grant, ok: true, inactive, grantType: "refresh_token" }),
      lookupGrant: () => grant,
      async verify() {
        reads++;
        if (!inactive && reads === 1) return "active";
        if (!inactive) {
          committed.resolve();
          if (inactiveChecks.length) await waiting.promise;
          return inactiveChecks.length ? "unavailable" : "active";
        }
        if (++queued === inactiveChecks.length) waiting.resolve();
        await waiting.promise;
        return initial;
      },
      attemptId: () => "attempt",
      reserve() { calls.reserved++; return true; },
      invoke() { calls.committed++; return token; },
      attemptStatus: () => ({ grant_id: "g", epoch: 1, state: "committed" }),
      responseDigest: () => "a".repeat(96),
      deny() { calls.denied++; },
      quarantineGrant() { calls.quarantined++; return true; },
      release() { calls.released++; return "released"; },
    });
  };
  const first = run(false);
  await committed.promise;
  const responses = await Promise.all([first, ...inactiveChecks.map(state => run(true, state))]);
  return { responses, calls };
}

test("H13 control releases an uncontested rotation once", { timeout: 2000 }, async () => {
  const { responses, calls } = await schedule([]);
  assert.deepEqual(responses, [token]);
  assert.deepEqual(calls, { reserved: 1, committed: 1, denied: 0, released: 1, quarantined: 0 });
});

test("H13 authority loss with seven replays withholds every credential", { timeout: 2000 }, async () => {
  const { responses, calls } = await schedule([...Array(6).fill("unavailable"), "inactive"]);
  assert.deepEqual(calls, { reserved: 1, committed: 1, denied: 1, released: 0, quarantined: 8 });
  // Characterize the observed failure. The hosted gate still permits at most one 503.
  assert.equal(responses.filter(r => r.status === 503).length, 7);
  assert.equal(responses.filter(r => r.status === 400).length, 1);
  for (const { status, body, headers } of responses) {
    assert.deepEqual(JSON.parse(body), { error: status === 503 ? "temporarily_unavailable" : "invalid_grant" });
    assert.deepEqual(headers["Cache-Control"], ["no-store"]);
  }
});

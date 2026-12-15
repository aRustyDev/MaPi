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

async function schedule(inactiveChecks, observe) {
  const traces = [];
  const committed = Promise.withResolvers();
  const waiting = Promise.withResolvers();
  const calls = { reserved: 0, committed: 0, denied: 0, released: 0, quarantined: 0 };
  let queued = 0;
  const run = (inactive, initial) => {
    const trace = [];
    traces.push(trace);
    let reads = 0;
    return orchestrateToken({ issuer, request }, {
      preflight: () => ({ ...grant, ok: true, inactive, grantType: "refresh_token" }),
      lookupGrant: () => grant,
      ...(observe && { observeAuthority(event) { trace.push(event); return observe(event); } }),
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
        if (initial instanceof Error) throw initial;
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
  return { responses, calls, traces };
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

test("H13 separates committed and reuse failures without exposing private authority results", async () => {
  const replies = ["unavailable", "inactive", new Error("private"), { id: "private" },
    "unavailable", "unavailable", "unavailable"];
  const { responses, calls, traces } = await schedule(replies, () => {});
  assert.deepEqual(traces[0], [
    { phase: "initial", outcome: "active" },
    { phase: "post_commit", outcome: "unavailable" },
  ]);
  const outcomes = ["unavailable", "inactive", "exception", "invalid_reply",
    "unavailable", "unavailable", "unavailable"];
  assert.deepEqual(traces.slice(1), outcomes.map(outcome => [{ phase: "reuse", outcome }]));
  assert.deepEqual(responses.map(r => r.status), [503, 503, 400, 503, 503, 503, 503, 503]);
  assert.equal(calls.released, 0);
  assert.equal(calls.denied, 1);
  assert.doesNotMatch(JSON.stringify({ traces, responses }), /private|access_token/);
});

test("H13 only the committed request returns 503 when all reuse checks are definitive", async () => {
  for (const observer of [() => { throw Error("offline"); }, async () => { throw Error("offline"); }]) {
    const { responses, calls } = await schedule(Array(7).fill("inactive"), observer);
    assert.deepEqual(responses.map(r => r.status), [503, 400, 400, 400, 400, 400, 400, 400]);
    assert.equal(calls.released, 0);
    assert.equal(calls.quarantined, 8);
    const control = await schedule([], observer);
    assert.deepEqual(control.responses, [token]);
    assert.equal(control.calls.released, 1);
  }
});

// Hold the committed request at the same post-commit authority failure and
// vary only which of its seven reuse checks receive a definitive denial.
test("H13 accounts for every unavailable reply across all 128 reuse schedules", { timeout: 10000 }, async () => {
  let withinLimit = 0;
  for (let mask = 0; mask < 128; mask++) {
    const checks = Array.from({ length: 7 }, (_, i) => mask & (1 << i) ? "unavailable" : "inactive");
    const { responses, calls, traces } = await schedule(checks, () => {});
    const expected = [503, ...checks.map(state => state === "inactive" ? 400 : 503)];
    assert.deepEqual(responses.map(response => response.status), expected, "mask " + mask);
    assert.deepEqual(traces[0], [
      { phase: "initial", outcome: "active" },
      { phase: "post_commit", outcome: "unavailable" },
    ]);
    assert.deepEqual(traces.slice(1), checks.map(outcome => [{ phase: "reuse", outcome }]));
    assert.deepEqual(calls, { reserved: 1, committed: 1, denied: 1, released: 0, quarantined: 8 });
    for (const { status, body, headers } of responses) {
      assert.deepEqual(JSON.parse(body), { error: status === 503 ? "temporarily_unavailable" : "invalid_grant" });
      assert.deepEqual(headers["Cache-Control"], ["no-store"]);
    }
    if (responses.filter(response => response.status === 503).length <= 1) withinLimit++;
  }
  assert.equal(withinLimit, 1);
});

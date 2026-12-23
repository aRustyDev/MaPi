// Run explicitly with a local checkout containing the two reviewed adapters.
// Neither adapter is present on the merged revision. Never substitute a mock
// for a missing adapter or use this diagnostic as a serving-version receipt.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Miniflare, convertV4MiniflareOptions } from "miniflare";
import { attribution, boundary, replyEvidence, unavailableByBoundary } from "./h13-attribution.mjs";
import { budgetEvidence } from "./h13-budget-evidence.mjs";
import { orchestrateToken } from "./token-orchestration.js";

const [root, option] = process.argv.slice(2);
assert.ok(root && (process.argv.length === 3 || (process.argv.length === 4 && ["--correlate", "--paired", "--isolated", "--single-fault", "--shared-fence", "--concurrent-fence"].includes(option))), "pass a checkout containing the pinned issuer and Session sources");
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
    const { fault, identity, slot } = await request.json();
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
    let settlement = "not-called";
    async function verify(value) {
      session = await HydraSessionAuthority.prototype.verify.call({ env }, value);
      if (fault === "lost") throw Error("private");
      if (fault === "issuer-deadline") return new Promise(() => {});
      return session;
    }
    // Observe the actual transport promise independently of the injected fault.
    // Snapshot when the issuer returns without waiting on a lost reply.
    issuer.env = fault === "missing" ? {} : { HYDRA_SESSION_AUTHORITY: { verify(value) {
      settlement = "pending";
      const pending = verify(value);
      pending.then(() => { settlement = "fulfilled"; }, () => { settlement = "rejected"; });
      return pending;
    } } };
    const started = performance.now();
    const result = await issuer.verifyAuthority(identity);
    return Response.json({ slot, session, owner, registry, result, settlement, elapsedMs: performance.now() - started });
  },
};
`;
const concurrent = option === "--concurrent-fence";
const shared = concurrent || option === "--shared-fence" ? [{
  name: "h13-shared", compatibilityDate: "2026-11-18",
  serviceBindings: { AUTHORITY: "h13-pair" },
  durableObjects: { TEST: { className: "Race", useSQLite: true } },
  modules: await Promise.all(["h13-shared-fence-worker.mjs", "token-orchestration.js", "issuer-fence.js"]
    .map(async path => ({ path, type: "ESModule", contents: await readFile(new URL(path, import.meta.url), "utf8") }))),
}] : [];
const runtime = new Miniflare(convertV4MiniflareOptions({
  host: "127.0.0.1", port: 0, telemetry: { enabled: false },
  workers: [...shared, { name: "h13-pair", compatibilityDate: "2026-11-18", modules: [
    { type: "ESModule", path: "probe.js", contents: probe },
    { type: "ESModule", path: "session.js", contents: sessionSource },
  ] }],
}));
const issuer = "https://issuer.example.test/oauth/project";
const grant = { issuer, grantId: "g", clientId: "client", userId: "user", subject: "user",
  projectId: "project", sessionId: "session", routeGeneration: 1, epoch: 1 };
const request = { method: "POST", path: "/oauth2/token", headers: {}, body: "grant_type=refresh_token" };
async function run(fault, phase, expected, lane = 0) {
  const calls = [], events = [], settlements = [];
  let quarantineAcknowledged = null;
  let released = 0, denied = 0, quarantined = 0, reserved = 0;
  const response = await orchestrateToken({ issuer, request }, {
    preflight: () => ({ ...grant, ok: true, inactive: phase === "reuse", grantType: "refresh_token" }),
    lookupGrant: () => grant,
    observeAuthority: event => events.push(event),
    async verify(identity) {
      const selected = phase === "post_commit" && calls.length === 0 ? "healthy" : fault;
      // No subject, credential or session identifier enters a correlation label.
      const slot = 2 * lane + calls.length;
      const reply = await runtime.dispatchFetch("http://localhost/", {
        method: "POST", body: JSON.stringify({ identity, fault: selected, slot }),
      });
      const { slot: returned, settlement, elapsedMs, ...trace } = await reply.json();
      assert.ok(Number.isFinite(elapsedMs) && elapsedMs >= 0);
      settlements.push(settlement);
      assert.equal(returned, slot);
      calls.push(trace);
      return trace.result;
    },
    attemptId: () => "attempt",
    reserve() { reserved++; return true; },
    invoke: () => ({ status: 200, body: '{"access_token":"fixture"}' }),
    attemptStatus: () => ({ grant_id: "g", epoch: 1, state: "committed" }),
    responseDigest: () => "a".repeat(96),
    deny() { denied++; },
    quarantineGrant() {
      quarantined++;
      quarantineAcknowledged = fault !== "quarantine";
      return quarantineAcknowledged;
    },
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
  const row = { fault, phase, status, ...calls.at(-1), released, denied, quarantined, quarantineAcknowledged };
  if (!option) console.log(JSON.stringify(row));
  return { ...row, lane, stages: calls.map((call, i) => ({
    slot: 2 * lane + i, phase: events[i].phase, settlement: settlements[i], ...call,
  })) };
}
function injectedCases() {
  // One committed request and seven reuse requests. Each gets a separate
  // synthetic transport. This is attribution evidence, not a shared grant race.
  return [
    ["lost", "post_commit", ["active", "unavailable", 1, 1, 503]],
    ["missing", "reuse", ["not_called", "unavailable", 0, 0, 503]],
    ["registry", "reuse", ["unavailable", "unavailable", 1, 0, 503]],
    ["owner", "reuse", ["unavailable", "unavailable", 1, 1, 503]],
    ["revoked", "reuse", ["inactive", "inactive", 1, 1, 400]],
    ["lost", "reuse", ["active", "unavailable", 1, 1, 503]],
    ["quarantine", "reuse", ["active", "active", 1, 1, 503]],
    ["issuer-deadline", "reuse", ["active", "unavailable", 1, 1, 503]],
  ];
}

// Start with a lost post-commit reply and seven definitive revocations.
// Reintroduce each injected reuse outcome separately. Lane four remains
// revoked and acts as a negative control for the attribution.
async function isolated() {
  const cases = injectedCases();
  const results = [];
  for (let changed = 0; changed < cases.length; changed++) {
    const rows = await Promise.all(cases.map((args, lane) =>
      lane === 0 || lane === changed
        ? run(...args, lane)
        : run("revoked", "reuse", ["inactive", "inactive", 1, 1, 400], lane)));
    assert.ok(rows.every(row => !row.released && row.quarantined === 1));
    const unavailable = rows.filter(row => row.status === 503).length;
    assert.equal(unavailable, changed && cases[changed][2][4] === 503 ? 2 : 1);
    const replies = replyEvidence(rows.flatMap(row => row.stages));
    results.push({ changedReuseLane: changed || null, unavailable,
      withinLimit: unavailable <= 1, replies, boundaries: unavailableByBoundary(rows) });
  }
  console.log(JSON.stringify({ scope: "local-isolated-reuse", servingVersionsVerified: false,
    lanesPerRun: cases.length, released: 0, results }));
}

// Keep the other seven lanes healthy. This separates failures introduced by
// a reuse fault from those already present in the lost-commit control.
async function singleFault() {
  const cases = injectedCases();
  const results = [];
  for (const [changed, [fault, phase, expected]] of cases.entries()) {
    const rows = await Promise.all(cases.map(([, stage], lane) => lane === changed
      ? run(fault, phase, expected, lane)
      : run("healthy", stage, ["active", "active", 1, 1, stage === "post_commit" ? 200 : 400], lane)));
    const unavailable = rows.filter(row => row.status === 503).length;
    const released = rows.filter(row => row.released).length;
    assert.equal(unavailable, Number(expected[4] === 503));
    assert.equal(released, Number(phase !== "post_commit"));
    assert.equal(rows[changed].released, 0);
    assert.equal(rows[changed].quarantined, 1);
    results.push({ lane: changed, fault, phase, unavailable, released,
      quarantineAcknowledged: rows[changed].quarantineAcknowledged,
      terminalAuthority: boundary(rows[changed].stages.at(-1)),
      replies: replyEvidence(rows.flatMap(row => row.stages)) });
  }
  console.log(JSON.stringify({ scope: "local-single-fault", servingVersionsVerified: false,
    lanesPerRun: cases.length, results }));
}

async function correlate() {
  const cases = injectedCases();
  const rows = await Promise.all(cases.map((args, lane) => run(...args, lane)));
  const stages = rows.flatMap(row => row.stages);
  assert.equal(stages.length, 9);
  assert.equal(new Set(stages.map(stage => stage.slot)).size, stages.length);
  assert.ok(rows.every(row => !row.released && row.quarantined === 1));
  const unavailable = rows.filter(row => row.status === 503).length;
  assert.equal(unavailable, 7);
  const replies = replyEvidence(stages);
  assert.deepEqual(replies, { rejected: 2, pending: 1 });
  const digest = text => createHash("sha256").update(text).digest("hex");
  console.log(JSON.stringify({ scope: "local-injected", rows, unavailable, withinLimit: unavailable <= 1,
    adapters: { issuer: digest(issuerSource), session: digest(sessionSource) },
    servingVersionsVerified: false, replies, boundaries: attribution(rows),
    unavailableBoundaries: unavailableByBoundary(rows) }));
}

async function paired() {
  // Run the same eight independent lanes as correlate, with only the
  // synthetic authority outcome changed to healthy.
  const phases = ["post_commit", "reuse", "reuse", "reuse", "reuse", "reuse", "reuse", "reuse"];
  const rows = await Promise.all(phases.map((phase, lane) =>
    run("healthy", phase, ["active", "active", 1, 1, phase === "post_commit" ? 200 : 400], lane)));
  assert.equal(rows.filter(row => row.status === 503).length, 0);
  assert.equal(rows.filter(row => row.released).length, 1);
  assert.ok(rows.every(row => row.stages.every(stage => stage.settlement === "fulfilled")));
  console.log(JSON.stringify({ scope: "local-healthy-control", lanes: rows.length,
    unavailable: 0, released: 1, servingVersionsVerified: false }));
}

// Rotate the original faults across contenders. A committed closure prevents
// subsequent Session calls. Never count a suppressed call as an observed fault.
async function sharedFence(code = false) {
  const [first, ...reuses] = injectedCases();
  const results = [];
  for (let i = 0; i < reuses.length; i++) {
    const order = [first, ...reuses.slice(i), ...reuses.slice(0, i)];
    const faults = order.map(([fault]) => fault);
    const reply = await runtime.dispatchFetch("http://localhost/", {
      method:"POST", body:JSON.stringify({scenario:(concurrent ? "receipt-concurrent-pinned-" : code ? "receipt-code-pinned-" : "receipt-pinned-") + i, faults}),
    });
    assert.equal(reply.status, 200);
    const row = await reply.json();
    assert.deepEqual(row.before, {attempt:"committed", open:true, neighbor:true, pending:0, released:0});
    assert.deepEqual(row.after, {attempt:"denied", open:false, neighbor:true, pending:1, released:0});
    assert.equal(row.tokenResponses, 0);
    assert.equal(row.schedules, 7 + row.lostReplies);
    assert.equal(row.lostReplies, Number(faults[1] === "quarantine"));
    assert.equal(row.reuseChecks, code ? 1 - row.lostReplies : 0);
    assert.equal(row.reuseInvokes, 0);
    assert.deepEqual(row.statuses, [503, !code || row.lostReplies ? 400 : order[1][2][4], ...Array(6).fill(400)]);
    assert.deepEqual(row.authority.map(r => r.slot), row.reuseChecks ? [0, 2, 1] : [0, 1]);
    assert.equal(row.authority[0].result, "active");
    assert.equal(row.authority.at(-1).settlement, "rejected");
    if (row.reuseChecks) {
      const {session, result, registry, owner} = row.authority[1];
      assert.deepEqual([session, result, registry, owner], order[1][2].slice(0,4));
    }
    // Distinguish a pending issuer deadline from a second rejected reply.
    // Count only observed calls. A skipped reuse contributes no settlement.
    const replies = replyEvidence(row.authority);
    assert.deepEqual(replies, {
      rejected: 1 + Number(row.reuseChecks && faults[1] === "lost"),
      pending: Number(row.reuseChecks && faults[1] === "issuer-deadline"),
    });
    const trace = crypto.randomUUID();
    const budget = budgetEvidence(row);
    // Preserve the whole response vector and actual observed state alongside
    // the derived budget. A passing diagnostic must not conceal a failing
    // response, an unobserved suppressed call, or a credential escape.
    results.push({firstReuse:faults[1], ...budget,
      before:row.before, after:row.after,
      schedules:row.schedules, reuseChecks:row.reuseChecks,
      reuseInvokes:row.reuseInvokes, lostReplies:row.lostReplies, replies,
      trace, authority:row.authority.map(r => {
        assert.ok(Number.isFinite(r.elapsedMs) && r.elapsedMs >= 0);
        return {slot:r.slot, boundary:boundary(r), settlement:r.settlement, elapsedMs:r.elapsedMs};
      })});
  }
  console.log(JSON.stringify({scope:concurrent ? "local-concurrent-grant" : code ? "local-code-control" : "local-shared-grant", servingVersionsVerified:false, results}));
  // The separate code control injects two independent failures. Count them
  // both. It must never be presented as a passing refresh collision.
  if (code) assert.equal(results.filter(row => !row.withinLimit).length, 5);
  else if (results.some(row => !row.withinLimit)) process.exitCode = 1;
}

try {
  if (concurrent || option === "--shared-fence") {
    await sharedFence();
    if (!concurrent) await sharedFence(true);
  }
  else if (option === "--correlate") await correlate();
  else if (option === "--single-fault") await singleFault();
  else if (option === "--paired") await paired();
  else if (option === "--isolated") await isolated();
  else {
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
  }
} finally {
  await runtime.dispose();
}

// Local only. Instrument the digest-checked scratch copy; never dispatch an alarm.
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import { wireIssuer } from "./h13-wasm-control.mjs";

export function instrument(source, override) {
  const pattern = override ? /^  async alarm\(\) \{\s*\}/gm : /^  async alarm\(\) \{([\s\S]*?)^  \}/gm;
  const matches = [...source.matchAll(pattern)];
  assert.equal(matches.length, 1, "alarm fixture drift");
  if (override) return source.replace(pattern, "");
  return source.replace(pattern, (_, body) => [
    "  async alarm(info) {",
    "    const event = this.beginLocal(info);",
    "    try {", body,
    "    } catch (err) { return this.endLocal(event, err); }",
    "    await this.endLocal(event);",
    "  }",
  ].join("\n"));
}

export async function wireAutomatic(directory) {
  await wireIssuer(directory, "candidate");
  for (const file of ["worker.js", "access-receipt-hydra-worker.mjs"]) {
    const path = join(directory, file);
    await writeFile(path, instrument(await readFile(path, "utf8"), file !== "worker.js"));
  }
}

export function verifySettlement(snapshot, count) {
  assert.equal(snapshot.pending, 0);
  assert.equal(snapshot.closed, count);
  assert.equal(snapshot.done, count);
  assert.deepEqual(snapshot.rows, [0, 0, 0, 0, 0]);
  assert.ok(snapshot.events.length, "no runtime event");
  let done = 0;
  for (const [index, event] of snapshot.events.entries()) {
    assert.equal(event.sequence, index + 1);
    if (index === 0) {
      assert.equal(event.retry, 0);
      assert.equal(event.isRetry, false);
    }
    assert.ok(Number.isSafeInteger(event.due) && event.at >= event.due, "undated or early alarm");
    assert.ok(event.finished >= event.at && event.at >= event.started);
    assert.ok(event.trace && event.scenario === snapshot.events[0].scenario);
    assert.equal(event.after.pending + event.after.done, count);
    assert.equal(event.trace, snapshot.events[0].trace);
    assert.equal(event.before.closed, count);
    assert.equal(event.after.closed, count);
    assert.equal(event.before.done, done);
    assert.equal(event.before.pending + done, count);
    assert.deepEqual(event.before.others, event.after.others);
    assert.deepEqual(event.after.others, snapshot.others);
    assert.ok(event.after.done >= done && event.after.done - done <= 32);
    if (event.outcome === "rollback") assert.deepEqual(event.after, event.before);
    done = event.after.done;
  }
  assert.equal(done, count);
}

export function unattended(events, persistedDue, readyAt, firstRead) {
  const resumed = events[1];
  return readyAt < persistedDue && resumed?.due === persistedDue &&
    resumed.at >= persistedDue && resumed.at < firstRead && resumed.retry === 0 &&
    events.some(e => e.after.pending === 0 && e.finished < firstRead);
}

export function verifyRediscovery(snapshot, receipt, due, readyAt, firstRead) {
  const wake = receipt.event;
  assert.equal(receipt.next, null);
  assert.ok(wake && Number.isSafeInteger(due) && wake.due === due);
  assert.ok(readyAt < due && due <= wake.at && wake.at <= wake.finished && wake.finished < firstRead);
  assert.ok(wake.backlog === 0 || wake.backlog === 1);
  verifySettlement(snapshot, 1);
  assert.equal(snapshot.alarm, null);
  const [entry] = snapshot.events;
  assert.equal(snapshot.events.length, 1);
  assert.equal(entry.outcome, "settled");
  assert.equal(entry.scenario, "missing-wakeup");
  assert.ok(wake.at <= entry.at && entry.finished < firstRead);
}

function report(scenario, snapshot, extra = {}) {
  const events = snapshot.events;
  const first = events[0];
  const finished = events.find(e => e.after.pending === 0 && e.outcome === "settled");
  console.log(JSON.stringify({ event: "hydra.automatic", scenario, trace: first?.trace,
    ...extra, pending: snapshot.pending, done: snapshot.done, rows: snapshot.rows,
    recoveryMs: finished ? finished.finished - first.at : null,
    attempts: events.map((e, i) => ({
      outcome: e.outcome, retry: e.retry, isRetry: e.isRetry, due: e.due, at: e.at,
      queueAgeMs: e.before.pending ? e.at - e.started : null, handlerMs: e.finished - e.at,
      lagMs: e.due === null ? null : e.at - e.due,
      intervalMs: i ? e.at - events[i - 1].at : null, rearmed: e.next !== null,
      before: e.before.pending, after: e.after.pending, advanced: e.after.done - e.before.done,
      unchanged: JSON.stringify(e.before) === JSON.stringify(e.after),
    })),
  }));
}

// Allowlist wire outcomes and timings. A rejected origin must never reach the DO.
async function observeExchange(rpc, req, origin) {
  const trace = crypto.randomUUID();
  for (const step of ["wrong-origin", "authority-outage", "recovered"]) {
    const start = performance.now();
    const r = await rpc("exchangeProbe", step === "wrong-origin" ? "https://invalid.example" : origin,
      req, step === "authority-outage");
    const callerMs = performance.now() - start;
    if (step === "wrong-origin") {
      assert.ok(r.denied && !r.reply && !r.checks);
    } else {
      assert.equal(r.denied, false);
      const failed = step === "authority-outage";
      assert.equal(r.reply.status, failed ? 503 : 200);
      if (failed) assert.ok(!/"(access_token|refresh_token|id_token)"/.test(r.reply.body));
      assert.deepEqual(r.checks.map(c => c.outcome), failed ? ["unavailable"] : ["active", "active"]);
    }
    console.log(JSON.stringify({ event: "hydra.local.exchange", trace, step, callerMs, edgeMs: r.edgeMs,
      issuerMs: r.issuerMs ?? null, status: r.reply?.status ?? null, session: r.checks ?? [],
      fixture: "driver-and-session-double" }));
    if (step === "recovered") return r.reply;
  }
}

export async function qualify({ rpc, authorize, identity, tokens, verifyLink, restart }) {
  const held = [];
  async function issue(sessionId, observe = false) {
    const req = await authorize({ ...identity, sessionId });
    const pre = await rpc("run", req, true);
    assert.equal(pre.ok, true);
    const pair = tokens(observe ? await observeExchange(rpc, req, new URL(identity.issuer).origin)
      : await rpc("orchestrate", req, ["active", "active"]));
    const { hash } = await verifyLink(pair, sessionId, pre.grantId);
    const refresh = { ...req, body: new URLSearchParams({ grant_type: "refresh_token",
      refresh_token: pair.refresh_token, client_id: "fixture-client" }).toString() };
    return { id: pre.grantId, hash, refresh };
  }
  async function neighbor(grant) {
    const state = await rpc("snapshot", grant.hash);
    assert.ok(state.released?.grantId === grant.id && state.row.active === 1, "neighbor changed");
  }
  async function denied(grant) {
    const response = await rpc("orchestrate", grant.refresh, ["active","active"]);
    assert.equal(response.status, 400);
    assert.ok(!/"(access_token|refresh_token|id_token)"/.test(response.body));
    assert.equal((await rpc("snapshot", grant.hash)).released, null);
  }
  async function until(predicate, timeout = 12000) {
    const end = Date.now() + timeout;
    let snapshot;
    do {
      snapshot = await rpc("inspect");
      if (predicate(snapshot)) return snapshot;
      await wait(75);
    } while (Date.now() < end);
    report("timeout", snapshot);
    throw Error("automatic cleanup watchdog expired");
  }

  const same = await issue("session-a");
  const other = await issue("session-b");
  const backlog = process.argv.includes("--backlog");
  const isolated = process.argv.includes("--missing-only");
  for (const scenario of backlog || isolated ? [] : ["ordinary", "rollback", "lost-ack", "concurrent", "collision"]) {
    const target = await issue("session-a");
    let result;
    if (scenario === "collision") {
      result = await rpc("collision", target.id, target.refresh);
      assert.equal(result.disclosed, false);
      assert.deepEqual(result.statuses, [400, 400]);
      assert.equal(result.calls, 2);
      const audit = await rpc("grantAudit", target.id);
      assert.deepEqual(audit.attempts.at(-1), { kind: "refresh", state: "denied" });
    } else {
      const armed = await rpc("closeTargets", scenario, [target.id]);
      assert.ok(armed.before.rows[3] > 0 && armed.before.rows[4] > 0);
      result = { scheduled: armed.scheduled };
    }
    const fault = ["rollback", "lost-ack"].includes(scenario);
    const state = await until(s => s.done === 1 && s.events.length >= (fault ? 2 : 1));
    report(scenario, state, result);
    if (result.scheduled != null) assert.equal(state.events[0].due, result.scheduled);
    verifySettlement(state, 1);
    if (fault) {
      const [first, retry] = state.events;
      assert.equal(first.outcome, scenario === "rollback" ? "rollback" : "ack-lost");
      assert.equal(first.after.done, scenario === "rollback" ? 0 : 1);
      assert.ok(first.before.rows[3] > 0 && first.before.rows[4] > 0);
      assert.equal(first.next, null);
      assert.equal(retry.outcome, "settled");
      if (!retry.isRetry || retry.retry !== 1 || retry.due !== first.due) held.push(scenario);
      if (scenario === "lost-ack") assert.deepEqual(retry.before, retry.after);
    }
    await denied(target);
    await neighbor(same);
    await neighbor(other);
  }
  if (backlog) {
    // Keep a same-session neighbor and a different session live through scoped cleanup.
    const selected = await issue("session-a");
    const grants = [same];
    for (let i = 1; i < 128; i++) {
      grants.push(await issue("session-a"));
      if ((i + 1) % 16 === 0) console.log(JSON.stringify({ event: "hydra.seed", count: i + 1 }));
    }
    const ids = grants.map(g => g.id);
    assert.equal(new Set([...ids, selected.id, other.id]).size, 130);
    await rpc("closeTargets", "scoped", [selected.id]);
    const scoped = await until(s => s.done === 1 && s.events.length);
    verifySettlement(scoped, 1);
    await denied(selected);
    await neighbor(other);
    for (const grant of grants) await neighbor(grant);
    report("scoped", scoped, { preservedSameSession: 128, preservedOtherSession: 1 });

    const armed = await rpc("closeTargets", "backlog", ids, identity);
    assert.deepEqual(armed.before.rows.slice(3), [128, 128]);
    const stopped = await until(s => s.events.length === 1);
    assert.equal(stopped.pending, 96);
    assert.equal(stopped.done, 32);
    assert.ok(stopped.events[0].continuation !== null);
    assert.ok(stopped.alarm > Date.now());
    await restart();
    await rpc("ready");
    const readyAt = Date.now();
    await wait(Math.max(0, stopped.alarm - readyAt) + 4000);
    const firstRead = Date.now();
    const observed = await rpc("inspect");
    const autonomous = unattended(observed.events, stopped.alarm, readyAt, firstRead);
    report("restart-readback", observed, { readyAt, firstRead, persistedDue: stopped.alarm, autonomous });
    if (!autonomous) held.push("unattended restart");
    const done = await until(s => s.done === 128 && s.alarm === null && s.events.at(-1)?.after.done === 128);
    verifySettlement(done, 128);
    assert.deepEqual(done.events.filter(e => e.before.pending).map(e => e.after.done), [32, 64, 96, 128]);
    await neighbor(other);
    await denied(grants[0]);
    await denied(grants.at(-1));
    await restart();
    await rpc("ready");
    const final = await rpc("inspect");
    verifySettlement(final, 128);
    assert.equal(final.alarm, null);
    assert.equal(final.events.at(-1).after.pending, 0);
    await neighbor(other);
    report("backlog", final, { autonomous, persistedAcrossSecondRestart: true });
  } else {
    const lost = await issue("session-a", true);
    const scenario = process.argv.includes("--unarmed-control") ? "unarmed-control" : "missing-wakeup";
    const armed = await rpc("closeTargets", scenario, [lost.id]);
    assert.equal(armed.scheduled, null);
    const before = await rpc("inspect");
    assert.equal(before.pending, 1);
    assert.equal(before.events.length, 0);
    await restart();
    await rpc("ready");
    const readyAt = Date.now();
    await wait(Math.max(0, (armed.due ?? readyAt + 8000) - readyAt) + 4000);
    const firstRead = Date.now();
    const cold = await rpc("inspect");
    if (scenario === "unarmed-control") {
      assert.equal(cold.pending, 1);
      assert.equal(cold.events.length, 0);
      const assisted = await until(s => s.done === 1 && s.events.length);
      verifySettlement(assisted, 1);
      report(scenario, assisted, { readyAt, firstRead, firstPending: cold.pending, autonomous: false });
    } else {
      const receipt = await rpc("watchReceipt");
      verifyRediscovery(cold, receipt, armed.due, readyAt, firstRead);
      assert.equal(await rpc("duplicateWake"), 0);
      assert.deepEqual(await rpc("inspect"), cold);
      report(scenario, cold, { readyAt, firstRead, watch: receipt.event, autonomous: true, duplicateEffects: 0 });
    }
    await denied(lost);
    await neighbor(same);
    await neighbor(other);

  }
  tokens(await rpc("orchestrate", other.refresh, ["active", "active"]));
  console.log(JSON.stringify({ event: "hydra.automatic.summary", held, neighborRotated: true, hosted: false }));
  assert.deepEqual(held, [], "missing automatic recovery evidence");
}

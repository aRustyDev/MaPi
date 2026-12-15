import { cancellation, grouped, stopChild } from "./harness-lifecycle.mjs";
import { randomUUID } from "node:crypto";
import { maxAttempts } from "./soak-retry.js";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { once } from "node:events";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
function number(name, fallback, max) {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isInteger(value) || value < 1 || value > max) throw new Error(`${name} must be an integer between 1 and ${max}`);
  return value;
}
const duration = number("KETO_SOAK_SECONDS", 30, 1800);
const rate = number("KETO_SOAK_CHECKS_PER_SECOND", 2, 15);
const count = number("KETO_SOAK_TUPLES_PER_PROJECT", 100, 25000);
if (count < 4) throw new Error("KETO_SOAK_TUPLES_PER_PROJECT must be at least 4");
const run = randomUUID().replaceAll("-", "");
const projects = ["t0p0", "t0p1", "t1p0", "t1p1"].map((id) => `${run}-${id}`);
const [hot, ...controls] = projects;
const metrics = {};
let errors = 0, retries = 0, staleAllows = 0, inFlight = 0, peakInFlight = 0, skipped = 0;
const tuple = (namespace, object, relation, subject_set) => ({ namespace, object, relation, subject_set });
const subject = (name) => ({ namespace: "User", object: name });
const delta = (action, relation_tuple) => ({ action, relation_tuple });
const check = (user) => tuple("File", "design", "view", subject(user));
const membership = (user) => tuple("Group", "staff", "members", subject(user));
const structure = [tuple("File", "design", "parents", { namespace: "Folder", object: "root" }), tuple("Folder", "root", "viewers", { namespace: "Group", object: "staff", relation: "members" })];
async function port() {
  const server = createServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  const p = server.address().port;
  await new Promise((done, reject) => server.close((error) => error ? reject(error) : done()));
  return p;
}
const listen = await port(), inspector = await port();
const origin = `http://127.0.0.1:${listen}`;
const { signal, release } = cancellation();
const child = spawn(process.execPath, [resolve(root, "node_modules/wrangler/bin/wrangler.js"), "dev", "--config", resolve(root, "src/experiments/keto-sqlite-do/wrangler.soak.jsonc"), "--ip", "127.0.0.1", "--port", String(listen), "--inspector-port", String(inspector)], { detached: grouped, env: { ...process.env, WRANGLER_SEND_METRICS: "false" }, stdio: ["ignore", "ignore", "ignore"] });
function record(label, elapsed) { (metrics[label] ??= []).push(elapsed); }
async function call(label, project, path, method, body, expected) {
  const started = performance.now();
  inFlight++; peakInFlight = Math.max(peakInFlight, inFlight);
  try {
    // Mutations are never retried: a lost response leaves their outcome unknown.
    const attempts = maxAttempts(method, label);
    for (let attempt = 0; attempt < attempts; attempt++) {
      signal.throwIfAborted();
      let response;
      try {
        response = await fetch(`${origin}${path}`, { method, headers: { "content-type": "application/json", "x-keto-fixture-project": project }, body: JSON.stringify(body), signal: AbortSignal.any([signal, AbortSignal.timeout(30000)]) });
      } catch (error) {
        if (attempt + 1 < attempts) { retries++; await delay(100 * (attempt + 1), undefined, { signal }); continue; }
        throw error;
      }
      if (response.status === 503 && attempt + 1 < attempts) { retries++; await delay(100 * (attempt + 1), undefined, { signal }); continue; }
      if (expected === undefined) {
        if (response.status !== 204) throw new Error(`unexpected status ${response.status}`);
      } else {
        if (response.status !== 200) throw new Error(`unexpected status ${response.status}`);
        const decision = await response.json();
        if (decision.allowed !== expected) {
          if (label === "freshDeny" && decision.allowed === true) staleAllows++;
          throw new Error("unexpected decision");
        }
      }
      return;
    }
  } catch (error) { errors++; throw error; }
  finally { inFlight--; record(label, performance.now() - started); }
}
const patch = (label, project, actions) => call(label, project, "/admin/relation-tuples", "PATCH", actions, undefined);
const decision = (label, project, user, allowed) => call(label, project, "/relation-tuples/check/openapi", "POST", check(user), allowed);
function summary(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const q = (n) => +sorted[Math.ceil(n * sorted.length) - 1].toFixed(2);
  return { count: sorted.length, p50Ms: q(.5), p95Ms: q(.95), p99Ms: q(.99), maxMs: +sorted.at(-1).toFixed(2) };
}
try {
  let ready = false;
  for (let i = 0; i < 300; i++) {
    signal.throwIfAborted();
    if (child.exitCode !== null || child.signalCode !== null) throw new Error("private loopback proxy exited before readiness");
    try { if ((await fetch(`${origin}/health`, { signal: AbortSignal.any([signal, AbortSignal.timeout(1000)]) })).ok) { ready = true; break; } } catch {}
    await delay(100, undefined, { signal });
  }
  if (!ready) throw new Error("private loopback proxy did not become ready");
  // Each DO receives its own deterministic graph and unrelated rows. Exact
  // row count includes structure and two memberships.
  for (const project of projects) {
    await patch("seed", project, [...structure, membership("control"), membership("mutable")].map((t) => delta("insert", t)));
    for (let offset = 4; offset < count; offset += 250) {
      const rows = Array.from({ length: Math.min(250, count - offset) }, (_, i) => delta("insert", tuple("File", `unrelated-${offset + i}`, "owners", subject("nobody"))));
      await patch("seed", project, rows);
    }
  }
  // Same subject and object names in separate objects prove independent state.
  await patch("isolationRevoke", controls[0], [delta("delete", membership("mutable"))]);
  await decision("isolationDeny", controls[0], "mutable", false);
  await decision("isolationAllow", hot, "mutable", true);
  await patch("isolationGrant", controls[1], [delta("insert", membership("foreign"))]);
  await decision("isolationForeignAllow", controls[1], "foreign", true);
  await decision("isolationForeignDeny", hot, "foreign", false);
  const stop = performance.now() + duration * 1000;
  let firstError;
  const outstanding = new Set();
  const schedule = (promise) => {
    const tracked = promise.catch((error) => { firstError ??= error; }).finally(() => outstanding.delete(tracked));
    outstanding.add(tracked);
  };
  let tick = performance.now(), index = 0;
  while (!signal.aborted && performance.now() < stop && !firstError) {
    if (inFlight < 16) schedule(decision(index % 10 === 0 ? "controlCheck" : "hotCheck", index % 10 === 0 ? controls[index % controls.length] : hot, "control", true));
    else skipped++;
    // Serial mutation/revoke cycle so fresh-deny starts after its acknowledgement.
    if (index % rate === 0 && ![...outstanding].some((p) => p.mutation)) {
      const mutation = (async () => {
        await patch("revoke", hot, [delta("delete", membership("mutable"))]);
        await decision("freshDeny", hot, "mutable", false);
        await patch("grant", hot, [delta("insert", membership("mutable"))]);
        await decision("freshAllow", hot, "mutable", true);
      })();
      const tracked = mutation.catch((error) => { firstError ??= error; }).finally(() => outstanding.delete(tracked));
      tracked.mutation = true; outstanding.add(tracked);
    }
    index++; tick = Math.max(tick + 1000 / rate, performance.now());
    await delay(Math.max(0, tick - performance.now()));
  }
  await Promise.all(outstanding);
  signal.throwIfAborted();
  if (firstError) throw firstError;
  console.log(JSON.stringify({ run, durationSeconds: duration, checksPerSecondTarget: rate, tuplesPerProject: count, syntheticProjects: 4, elapsedIncludes: "loopback and remote binding", retries, errors, staleAllows, skipped, peakInFlight, latency: Object.fromEntries(Object.entries(metrics).map(([name, values]) => [name, summary(values)])) }));
} catch (error) {
  console.error(JSON.stringify({ run, errors, retries, staleAllows, skipped, peakInFlight, incomplete: true, error: (signal.reason ?? error).message, latency: Object.fromEntries(Object.entries(metrics).map(([name, values]) => [name, summary(values)])) }));
  process.exitCode ||= 1;
} finally {
  try { await stopChild(child); } finally { release(); }
}

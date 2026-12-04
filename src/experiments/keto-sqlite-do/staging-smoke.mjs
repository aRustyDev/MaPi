import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { once } from "node:events";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const phase = process.argv[2];
const run = process.argv[3] || (phase === "redeploy" ? "" : randomUUID());
if (!["initial", "redeploy", "receipts"].includes(phase) || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(run)) {
  throw new Error("Usage: node staging-smoke.mjs initial [run-uuid] | redeploy run-uuid | receipts [run-uuid]");
}
async function port() {
  const server = createServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  const result = server.address().port;
  await new Promise((done, reject) => server.close((error) => error ? reject(error) : done()));
  return result;
}
const listen = await port(), inspector = await port();
const child = spawn(process.execPath, [resolve(root, "node_modules/wrangler/bin/wrangler.js"), "dev", "--config", resolve(root, "src/experiments/keto-sqlite-do/wrangler.smoke.jsonc"), "--ip", "127.0.0.1", "--port", String(listen), "--inspector-port", String(inspector)], { env: { ...process.env, WRANGLER_SEND_METRICS: "false" }, stdio: ["ignore", "pipe", "pipe"] });
let logs = "";
child.stdout.on("data", (chunk) => { logs += chunk; });
child.stderr.on("data", (chunk) => { logs += chunk; });
try {
  let ready = false;
  for (let i = 0; i < 300; i++) {
    if (child.exitCode !== null) throw new Error(`Wrangler exited before ready: ${logs}`);
    try { if ((await fetch(`http://127.0.0.1:${listen}/`, { signal: AbortSignal.timeout(1000) })).status === 405) { ready = true; break; } } catch {}
    await delay(100);
  }
  if (!ready) throw new Error(`Wrangler did not become ready: ${logs}`);
  const response = await fetch(`http://127.0.0.1:${listen}/`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ run, phase }), signal: AbortSignal.timeout(120000) });
  const body = await response.text();
  console.log(body);
  if (!response.ok) process.exitCode = 1;
} finally {
  if (child.exitCode === null && child.signalCode === null) { const exit = once(child, "exit"); child.kill("SIGTERM"); await exit; }
}

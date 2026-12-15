import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createConnection } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { setTimeout as delay } from "node:timers/promises";

// Copy the real scheduler into a private tree with only a fake Wrangler binary.
// The test never loads the remote service configuration.
const proxy = `
const http = require("node:http");
const fs = require("node:fs");
const port = Number(process.argv[process.argv.indexOf("--port") + 1]);
const hold = process.env.HOLD;
if (hold === "seed") process.on("SIGTERM", () => {});
http.createServer((req, res) => {
  const health = req.url === "/health";
  if (health && hold !== "startup") return res.end("ready");
  fs.appendFileSync("requests", req.method + " " + req.url + "\\n");
  fs.writeFileSync("ready.tmp", JSON.stringify({port, pid:process.pid}));
  fs.renameSync("ready.tmp", "ready");
  // Hold the first request open until parent-only cancellation.
}).listen(port, "127.0.0.1");
`;

for (const [signal, hold, status] of [["SIGTERM", "startup", 143], ["SIGINT", "seed", 130]]) {
  test(`${signal} during ${hold} stops intake and retires the loopback group`, {timeout: 12000}, async t => {
    const dir = await mkdtemp(join(tmpdir(), "keto-cancel-"));
    const harness = join(dir, "src/experiments/keto-sqlite-do");
    const bin = join(dir, "node_modules/wrangler/bin");
    let child, witness;
    t.after(async () => {
      if (child?.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
      if (witness) {
        try { process.kill(witness.pid, "SIGKILL"); } catch (error) { if (error.code !== "ESRCH") throw error; }
      }
      await rm(dir, {recursive:true, force:true});
    });
    await mkdir(harness, {recursive:true});
    await mkdir(bin, {recursive:true});
    await writeFile(join(dir, "package.json"), '{"type":"module"}');
    await writeFile(join(bin, "wrangler.js"), proxy);
    for (const name of ["hosted-soak.mjs", "soak-retry.js", "harness-lifecycle.mjs"]) {
      await copyFile(new URL(name, import.meta.url), join(harness, name));
    }
    child = spawn(process.execPath, [join(harness, "hosted-soak.mjs")], {
      cwd: dir, env: {PATH: process.env.PATH, HOLD: hold}, stdio:["ignore", "pipe", "pipe"],
    });
    let error = "", output = "";
    child.stderr.on("data", chunk => error += chunk);
    child.stdout.on("data", chunk => output += chunk);
    const closed = once(child, "close");
    for (let attempt=0; attempt<200 && !witness; attempt++) {
      try { witness = JSON.parse(await readFile(join(dir, "ready"), "utf8")); }
      catch (e) { if (e.code !== "ENOENT") throw e; await delay(20); }
    }
    assert.ok(witness, error);
    child.kill(signal);
    assert.deepEqual(await closed, [status, null]);
    assert.equal(output, "");
    assert.equal(JSON.parse(error).incomplete, true);
    assert.match(JSON.parse(error).error, new RegExp(signal));
    assert.equal(await readFile(join(dir, "requests"), "utf8"), hold === "startup" ? "GET /health\n" : "PATCH /admin/relation-tuples\n");
    const { pid, port } = witness;
    assert.throws(() => process.kill(pid, 0), {code:"ESRCH"});
    witness = undefined;
    const client = createConnection({port, host:"127.0.0.1"});
    try { await assert.rejects(once(client, "connect"), {code:"ECONNREFUSED"}); }
    finally { client.destroy(); }
  });
}

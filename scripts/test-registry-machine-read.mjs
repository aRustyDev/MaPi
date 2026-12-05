import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { resolve } from "node:path";
import { setTimeout } from "node:timers/promises";

async function freePort() {
  const socket = createServer().listen(0, "127.0.0.1");
  await once(socket, "listening");
  const port = socket.address().port;
  await new Promise((done) => socket.close(done));
  return port;
}

const directory = await mkdtemp(resolve(tmpdir(), "mapi-registry-machine-read-"));
const address = await freePort();
const inspector = await freePort();
const envFile = resolve(directory, "empty.env");
await writeFile(envFile, "");
const server = spawn(process.execPath, [resolve("node_modules/wrangler/bin/wrangler.js"), "dev", "--local", "--config", "scripts/registry-machine-read-test.wrangler.jsonc", "--env-file", envFile, "--ip", "127.0.0.1", "--port", String(address), "--inspector-port", String(inspector), "--persist-to", directory], {
  stdio: ["ignore", "ignore", "inherit"],
  env: { ...process.env, WRANGLER_LOG_PATH: resolve(directory, "wrangler.log"), WRANGLER_SEND_METRICS: "false" },
});
try {
  const base = `http://127.0.0.1:${address}`;
  for (const name of ['fresh', 'partial', 'metadataCost', 'legacy', 'guarded', 'diagnostic']) {
    let response;
    for (let attempt = 0; attempt < 100; attempt++) {
      if (server.exitCode !== null) throw new Error('Wrangler exited before readiness');
      try { response = await fetch(`${base}/${name}/${name}`); break; }
      catch { await setTimeout(200); }
    }
    if (!response) throw new Error('Wrangler did not become ready');
    let result = await response.json();
    assert.equal(response.status, 200, result.error);
    assert.equal(result.ok, true);
    if (name === 'metadataCost') console.log(`Registry metadata rows read: ${JSON.stringify({ normal: result.normal, bloated: result.bloated })}.`);
    {
      assert.equal((await fetch(`${base}/evict/${name}`)).status, 204);
      response = await fetch(`${base}/${name === 'legacy' ? 'coldActive' : name === 'guarded' ? 'coldGuarded' : name}/${name}`);
      result = await response.json();
      assert.equal(response.status, 200, result.error);
    }
  }
  console.log('Cold machine registry reads preserve schema, routes, and recovery epochs.');
} finally {
  if (server.exitCode === null && server.signalCode === null) {
    const stopped = once(server, "exit");
    server.kill("SIGTERM");
    await stopped;
  }
  await rm(directory, { recursive: true, force: true });
}

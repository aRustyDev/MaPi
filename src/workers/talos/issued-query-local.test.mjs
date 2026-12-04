import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

async function port() { const socket = createServer().listen(0, '127.0.0.1'); await once(socket, 'listening'); const value = socket.address().port; await new Promise(done => socket.close(done)); return value; }
const directory = await mkdtemp(resolve(tmpdir(), 'mapi-issued-query-'));
const address = await port(), inspector = await port();
const envFile = resolve(directory, 'empty.env'); await writeFile(envFile, '');
const child = spawn(process.execPath, [resolve('node_modules/wrangler/bin/wrangler.js'), 'dev', '--local', '--config', 'src/workers/talos/issued-query-test.wrangler.jsonc', '--env-file', envFile, '--ip', '127.0.0.1', '--port', String(address), '--inspector-port', String(inspector), '--persist-to', directory], { stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_LOG_PATH: resolve(directory, 'wrangler.log') } });
try {
  for (const path of ['/normal', '/alternate', '/missing-column']) {
    let response;
    for (let n = 0; n < 100; n++) {
      if (child.exitCode !== null) throw Error('Local fixture exited');
      try { response = await fetch(`http://127.0.0.1:${address}${path}`, { method: 'POST', signal: AbortSignal.timeout(3000) }); break; } catch { await sleep(100); }
    }
    assert.equal(response?.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
  }
  console.log('Local issued-key query codec and read-only checks passed.');
} finally {
  if (child.exitCode === null && child.signalCode === null) { const exited = once(child, 'exit'); child.kill('SIGTERM'); await exited; }
  await rm(directory, { recursive: true, force: true });
}

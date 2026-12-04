import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

async function port() { const s = createServer().listen(0, '127.0.0.1'); await once(s, 'listening'); const n = s.address().port; await new Promise(done => s.close(done)); return n; }
const dir = await mkdtemp(resolve(tmpdir(), 'mapi-grant-owner-'));
const envFile = resolve(dir, 'empty.env'); await writeFile(envFile, '');
let server, diagnostic = '';
async function start() {
  const p = await port(), inspector = await port();
  server = spawn(process.execPath, [resolve('node_modules/wrangler/bin/wrangler.js'), 'dev', '--local', '--config', 'scripts/grant-owner-proof.wrangler.jsonc', '--env-file', envFile, '--ip', '127.0.0.1', '--port', String(p), '--inspector-port', String(inspector), '--persist-to', dir], {stdio: ['ignore', 'ignore', 'pipe'], env: {...process.env, WRANGLER_LOG_PATH: resolve(dir, 'wrangler.log'), WRANGLER_SEND_METRICS: 'false'}});
  server.stderr.on('data', chunk => { diagnostic = (diagnostic + chunk).slice(-10000); });
  for (let n = 0; n < 150; n++) {
    if (server.exitCode !== null) throw Error('workerd exited');
    try { const r = await fetch(`http://127.0.0.1:${p}/ready`); if (r.status === 404) return p; } catch {}
    await delay(100);
  }
  throw Error('workerd not ready');
}
async function stop() { if (server && server.exitCode === null && server.signalCode === null) { const exited = once(server, 'exit'); server.kill('SIGTERM'); await exited; } }
async function phase(p, name) { const r = await fetch(`http://127.0.0.1:${p}/${name}`, {signal: AbortSignal.timeout(30000)}); const body = await r.json(); assert.equal(r.status, 200, JSON.stringify(body)); assert.equal(body.ok, true); return body.receipt; }
try { const p = await start(); const receipt = await phase(p, 'first'); await stop(); const next = await start(); assert.deepEqual(await phase(next, 'restart'), receipt); console.log('Local grant owner revocation, scoped replay and workerd restart proof passed.'); }
catch (error) { if (diagnostic) console.error(diagnostic); throw error; }
finally { await stop(); await rm(dir, {recursive: true, force: true}); }

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { setTimeout } from 'node:timers/promises';
async function port() { const s=createServer().listen(0,'127.0.0.1'); await once(s,'listening'); const p=s.address().port; await new Promise(done=>s.close(done)); return p; }
const dir = await mkdtemp(resolve(tmpdir(), 'mapi-hydra-retention-'));
const address = await port(), inspector = await port(), envFile = resolve(dir, 'empty.env');
await writeFile(envFile, '');
const server = spawn(process.execPath, [resolve('node_modules/wrangler/bin/wrangler.js'), 'dev', '--local', '--config', 'scripts/hydra-retention-qualification.wrangler.jsonc', '--env-file', envFile, '--ip', '127.0.0.1', '--port', String(address), '--inspector-port', String(inspector), '--persist-to', dir], { stdio: ['ignore','ignore','inherit'], env: { ...process.env, WRANGLER_LOG_PATH: resolve(dir,'wrangler.log'), WRANGLER_SEND_METRICS: 'false' } });
try {
  let response;
  for (let i=0; i<100; i++) {
    if (server.exitCode !== null) throw Error('workerd exited before readiness');
    try { response = await fetch(`http://127.0.0.1:${address}/`, { signal: AbortSignal.timeout(120000) }); break; }
    catch (error) { if (error.name === 'TimeoutError') throw error; await setTimeout(200); }
  }
  assert(response && response.status === 200, 'retention fixture');
  const result = await response.json();
  assert.equal(result.empty.rows, 0); assert.equal(result.tenK.rows, 10000); assert.equal(result.hundredK.rows, 100000);
  assert(result.hundredK.plan.some(line => /USING (?:COVERING )?INDEX/i.test(line)), 'completion lookup must use an index');
  console.log(JSON.stringify(result));
} finally {
  if (server.exitCode === null && server.signalCode === null) { const stopped=once(server,'exit'); server.kill('SIGTERM'); await stopped; }
  await rm(dir,{recursive:true,force:true});
}

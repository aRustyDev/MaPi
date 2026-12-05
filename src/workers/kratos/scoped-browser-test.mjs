import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import net from 'node:net';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

const wrangler = process.env.MAPI_WRANGLER ?? resolve('node_modules/.bin/wrangler');
const dir = await mkdtemp(resolve(tmpdir(), 'mapi-scope-'));
const vars = process.argv.includes('--parallel-flows') ? ['--var', 'KRATOS_BROWSER_PARALLEL_FLOWS:true'] : [];
async function run(path) {
  const socket = net.createServer();
  await new Promise((done, fail) => socket.once('error', fail).listen(0, '127.0.0.1', done));
  const port = socket.address().port;
  await new Promise(done => socket.close(done));
  const child = spawn(wrangler, ['dev', '--config', 'src/workers/kratos/wrangler.scoped-browser.jsonc', '--ip', '127.0.0.1', '--port', String(port), '--persist-to', dir, '--local', ...vars], { env: {...process.env, CI:'1'}, stdio:['ignore','pipe','pipe'] });
  let logs = ''; for (const stream of [child.stdout, child.stderr]) stream.on('data', chunk => { logs += chunk; });
  try {
    let response;
    for (let attempt = 0; attempt < 120; attempt++) {
      if (child.exitCode !== null) throw new Error(`wrangler exited: ${logs}`);
      try {
        response = await fetch(`http://127.0.0.1:${port}${path}`, {signal:AbortSignal.timeout(10000)});
        break;
      } catch (error) {
        if (error.name === 'TimeoutError') throw error;
        await new Promise(done => setTimeout(done, 250));
      }
    }
    if (!response) throw new Error(`wrangler did not start: ${logs}`);
    const body = await response.json();
    assert.equal(response.status, 200, JSON.stringify(body));
    assert.equal(body.ok, true);
    assert.equal(body.parallelFlows, vars.length > 0);
    return body;
  } finally {
    if (child.exitCode === null) {
      const exited = new Promise(done => child.once('exit', done));
      child.kill('SIGTERM');
      await Promise.race([exited, new Promise(done => setTimeout(done, 5000))]);
      if (child.exitCode === null) { child.kill('SIGKILL'); await exited; }
    }
  }
}
try {
  const body = await run('/run');
  console.log('Verified scoped browser fixture:', body.cases.join(', '));
} finally { await rm(dir, {recursive:true, force:true}); }

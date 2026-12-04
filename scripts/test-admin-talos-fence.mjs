import assert from 'node:assert/strict';
import { generateKeyPairSync, randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { request } from 'node:http';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { setTimeout as pause } from 'node:timers/promises';

const directory = await mkdtemp(resolve(tmpdir(), 'mapi-admin-talos-fence-'));
const listener = createServer().listen(0, '127.0.0.1');
await once(listener, 'listening');
const port = listener.address().port;
await new Promise(done => listener.close(done));
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
const { MAPI_MASTER_KEY, TALOS_HMAC, MAPI_TALOS_ADMIN_CONTROL_TOKEN } = {
  MAPI_MASTER_KEY: Buffer.from(JSON.stringify({ id: 'master-test', pem: privateKey })).toString('base64'),
  TALOS_HMAC: randomBytes(32).toString('hex'), MAPI_TALOS_ADMIN_CONTROL_TOKEN: randomBytes(32).toString('hex'),
};
let server;
async function stop() {
  if (!server || server.exitCode !== null || server.signalCode !== null) return;
  const exited = once(server, 'exit');
  server.kill('SIGTERM');
  await exited;
}
async function start(projects) {
  const envFile = resolve(directory, 'worker.env');
  const scope = projects ? `\nMAPI_TALOS_ADMIN_PROJECTS='${JSON.stringify(projects)}'\nTALOS_ADMIN_FENCE_PROJECTS='${JSON.stringify(projects)}'` : '';
  await writeFile(envFile, `MAPI_MASTER_KEY=${MAPI_MASTER_KEY}\nTALOS_HMAC=${TALOS_HMAC}\nMAPI_TALOS_ADMIN_CONTROL_TOKEN=${MAPI_TALOS_ADMIN_CONTROL_TOKEN}${scope}\n`, { mode: 0o600 });
  server = spawn(process.execPath, [resolve('node_modules/wrangler/bin/wrangler.js'), 'dev', '--local', '--config',
    'scripts/admin-talos-fence-test.wrangler.jsonc', '--env-file', envFile, '--ip', '127.0.0.1', '--port', String(port), '--inspector-port', '0', '--persist-to', directory],
  { stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, WRANGLER_LOG_PATH: resolve(directory, 'wrangler.log'), WRANGLER_SEND_METRICS: 'false' } });
}
async function call(path) {
  for (let attempt = 0; attempt < 120; attempt++) {
    if (server.exitCode !== null) throw Error('Local workerd exited');
    try {
      return await new Promise((accept, reject) => {
        const req = request({ hostname: '127.0.0.1', port, path, agent: false, signal: AbortSignal.timeout(60_000) }, async res => {
          try {
            let text = '';
            for await (const chunk of res) text += chunk;
            const body = JSON.parse(text);
            if (res.statusCode !== 200) throw Error(body.error ?? 'Fixture failed');
            accept(body);
          } catch (error) { reject(error); }
        });
        req.on('error', reject);
        req.end();
      });
    } catch (error) { if (error.code !== 'ECONNREFUSED') throw error; }
    await pause(200);
  }
  throw Error('Local workerd did not start');
}
try {
  await start();
  const projects = await call('/prepare');
  assert.equal(projects.length, 2);
  await stop();
  await start(projects);
  assert.deepEqual(await call('/test'), { ok: true });
  console.log('Real local Nextgen session, dedicated Keto grant and Talos commit/cancel fence passed.');
} finally { await stop(); await rm(directory, { recursive: true, force: true }); }

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

const temp = await mkdtemp(resolve(tmpdir(), 'machine-bootstrap-'));
const script = resolve('src/workers/machine-stage/bootstrap.mjs');
const tenantScript = resolve('src/workers/machine-stage/prepare-tenant-map.mjs');
const secrets = resolve(temp, '.mapi/machine-private');
const calls = [];
const server = createServer(async (request, response) => {
  const chunks = []; for await (const chunk of request) chunks.push(chunk);
  calls.push({ path: request.url, auth: request.headers.authorization, body: JSON.parse(Buffer.concat(chunks)) });
  response.writeHead(200, { 'content-type': 'application/json' });
  response.end(JSON.stringify({ projectId: calls.length === 1 ? 'proj_a' : 'proj_b' }));
});
async function run(file, args) {
  const child = spawn(process.execPath, [file, ...args], { cwd: temp, stdio: ['ignore', 'pipe', 'pipe'] });
  let output = ''; child.stdout.on('data', x => output += x); child.stderr.on('data', x => output += x);
  const [code] = await once(child, 'exit'); return { code, output };
}
try {
  await mkdir(secrets, { recursive: true, mode: 0o700 });
  await writeFile(resolve(secrets, 'owner.json'), JSON.stringify({ MAPI_OPERATOR_TOKEN: 'synthetic-secret' }), { mode: 0o600 });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const url = `http://127.0.0.1:${server.address().port}`;
  const first = await run(script, [url]); assert.equal(first.code, 0); assert.ok(!first.output.includes('synthetic-secret'));
  assert.deepEqual(calls.map(x => x.path), ['/a/_mapi/admin/init', '/a/_mapi/admin/projects']);
  assert.ok(calls.every(x => x.auth === 'Bearer synthetic-secret'));
  assert.equal(calls[1].body.origin, 'https://b.machine-stage.invalid');
  const fixtures = JSON.parse(await readFile(resolve(secrets, 'fixtures.json'), 'utf8'));
  assert.deepEqual(fixtures.map(x => x.projectId), ['proj_a', 'proj_b']);
  assert.equal((await stat(resolve(secrets, 'fixtures.json'))).mode & 0o777, 0o600);
  assert.notEqual((await run(script, [url])).code, 0); assert.equal(calls.length, 2);
  assert.equal((await run(tenantScript, [resolve(secrets, 'fixtures.json')])).code, 0);
  const protectedMap = JSON.parse(await readFile(resolve(secrets, 'tenant.json'), 'utf8'));
  assert.deepEqual(JSON.parse(protectedMap.MAPI_MACHINE_TENANT_MAP), fixtures.map(({projectId, tenantId}) => ({projectId, tenantId})));
  assert.equal((await stat(resolve(secrets, 'tenant.json'))).mode & 0o777, 0o600);
  assert.notEqual((await run(tenantScript, [resolve(secrets, 'fixtures.json')])).code, 0);
  console.log('Loopback bootstrap writes protected, distinct synthetic scopes and refuses overwrite.');
} finally { server.close(); await rm(temp, { recursive: true, force: true }); }

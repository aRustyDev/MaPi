import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const build = resolve(root, '.mapi/keto-sqlite-do');
const executable = resolve(build, 'keto');
const state = mkdtempSync(resolve(tmpdir(), 'keto-contract-'));
const config = resolve(state, 'keto.json');
const serve = Object.fromEntries(['read', 'write', 'metrics', 'opl'].map((name) => [name, { host: '127.0.0.1', port: 0, write_listen_file: pathToFileURL(resolve(state, name)).href }]));
writeFileSync(config, JSON.stringify({ dsn: `sqlite://file:${resolve(state, 'oracle.db')}?_fk=true`, namespaces: { location: pathToFileURL(resolve(build, 'source/contrib/rewrites-example/namespaces.keto.ts')).href, experimental_strict_mode: false }, limit: { max_read_depth: 16, max_read_width: 100 }, serve, log: { level: 'error' } }));
let server;
let diagnostics = '';
async function request(base, path, method = 'GET', body) {
  const response = await fetch(base + path, { method, redirect: 'manual', signal: AbortSignal.timeout(5000), headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null, location: response.headers.get('location') };
}
try {
  const migration = spawnSync(executable, ['migrate', 'up', '--yes', '--config', config], { encoding: 'utf8' });
  if (migration.error || migration.status !== 0) throw new Error(`migration failed: ${migration.error || migration.stderr}`);
  server = spawn(executable, ['serve', '--sqa-opt-out', '--config', config], { stdio: ['ignore', 'pipe', 'pipe'] });
  server.stdout.on('data', (x) => { diagnostics += x; });
  server.stderr.on('data', (x) => { diagnostics += x; });
  for (let n = 0; n < 200 && !['read', 'write'].every((name) => existsSync(resolve(state, name)) && readFileSync(resolve(state, name), 'utf8').trim()); n++) {
    if (server.exitCode !== null) throw new Error(`server exited: ${diagnostics}`);
    await delay(50);
  }
  const url = (name) => `http://${readFileSync(resolve(state, name), 'utf8').trim()}`;
  const read = url('read'), write = url('write');
  const owner = { namespace: 'File', object: 'design', relation: 'owners', subject_set: { namespace: 'User', object: 'alice' } };
  const patch = (action, relation_tuple) => ({ action, relation_tuple });
  assert.equal((await request(write, '/admin/relation-tuples', 'PATCH', [patch('insert', owner)])).status, 204);
  for (const who of ['alice', 'bob']) for (const method of ['GET', 'POST']) for (const suffix of ['', '/openapi']) {
    const tuple = { ...owner, relation: 'view', subject_set: { namespace: 'User', object: who } };
    const query = new URLSearchParams({ namespace: 'File', object: 'design', relation: 'view', 'subject_set.namespace': 'User', 'subject_set.object': who, 'subject_set.relation': '' });
    const response = await request(read, `/relation-tuples/check${suffix}${method === 'GET' ? `?${query}` : ''}`, method, method === 'POST' ? tuple : undefined);
    assert.equal(response.status, who === 'bob' && !suffix ? 403 : 200, `${method} ${suffix} ${who}: ${JSON.stringify(response)}`);
    assert.deepEqual(response.body, { allowed: who === 'alice' });
  }
  const invalid = await request(write, '/admin/relation-tuples', 'PATCH', [patch('delete', owner), patch('invalid', owner)]);
  assert.equal(invalid.status, 400);
  assert.equal((await request(read, '/relation-tuples/check/openapi', 'POST', { ...owner, relation: 'view' })).body.allowed, true, 'invalid batch must not delete');
  assert.equal((await request(write, '/admin/relation-tuples', 'PATCH', [patch('delete', owner)])).status, 204);
  assert.deepEqual((await request(read, '/relation-tuples/check/openapi', 'POST', { ...owner, relation: 'view' })).body, { allowed: false });
  const empty = await request(read, '/relation-tuples?namespace=File&object=design');
  assert.deepEqual(empty, { status: 200, body: { relation_tuples: [], next_page_token: '' }, location: null });
  const others = ['alice', 'bob', 'carol'].map((name) => ({ ...owner, subject_set: { namespace: 'User', object: name } }));
  assert.equal((await request(write, '/admin/relation-tuples', 'PATCH', others.map((t) => patch('insert', t)))).status, 204);
  const seen = [];
  let token = '';
  for (let page = 0; page < 5; page++) {
    const params = new URLSearchParams({ namespace: 'File', object: 'design', page_size: '2', ...(token ? { page_token: token } : {}) });
    const result = await request(read, `/relation-tuples?${params}`);
    assert.equal(result.status, 200);
    if (page === 0) { assert.equal(result.body.relation_tuples.length, 2); assert.ok(result.body.next_page_token); }
    seen.push(...result.body.relation_tuples.map((t) => t.subject_set.object));
    token = result.body.next_page_token;
    if (!token) break;
    assert.ok(page < 4, 'pagination must terminate');
  }
  assert.deepEqual(seen.sort(), ['alice', 'bob', 'carol']);
  assert.equal(token, '');
  console.log('Native Keto SQLite check and atomic mutation contract passed.');
} finally {
  if (server && server.exitCode === null) { server.kill('SIGTERM'); await Promise.race([new Promise((done) => server.once('exit', done)), delay(5000)]); if (server.exitCode === null) server.kill('SIGKILL'); }
  rmSync(state, { recursive: true, force: true });
}

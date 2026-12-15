import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { createServer } from 'node:net';
import { createServer as createHttpServer } from 'node:http';
import { once } from 'node:events';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { randomBytes, randomUUID } from 'node:crypto';
import { tmpdir } from 'node:os';

const work = resolve('.mapi/talos-poc');
const temp = await mkdtemp(resolve(tmpdir(), 'talos-poc-'));
const tokenA = randomBytes(24).toString('hex'), tokenB = randomBytes(24).toString('hex');
const adminA1 = randomBytes(24).toString('hex'), adminA2 = randomBytes(24).toString('hex'), adminB2 = randomBytes(24).toString('hex');
const hmac = randomBytes(32).toString('hex');
const processes = [];
async function port() { const s = createServer().listen(0, '127.0.0.1'); await once(s, 'listening'); const p = s.address().port; await new Promise(r => s.close(r)); return p; }
function run(command, args, env = {}) { const child = spawn(command, args, { stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, ...env } }); processes.push(child); return child; }
async function stop(child) { if (child.exitCode === null && child.signalCode === null) { const exit = once(child, 'exit'); child.kill('SIGTERM'); await exit; } }
async function ready(url, child) { for (let i = 0; i < 250; i++) { if (child.exitCode !== null) throw Error(`Server exited: ${child.exitCode}`); try { await fetch(url); return; } catch { await delay(200); } } throw Error('Server startup timed out'); }
async function post(base, route, data, token) { const r = await fetch(base + route, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(data), redirect: 'manual' }); const text = await r.text(); return { status: r.status, body: text ? JSON.parse(text) : {}, location: r.headers.get('location') }; }
const issued = '/v2alpha1/admin/issuedApiKeys', verify = '/v2alpha1/admin/apiKeys:verify';
const requestId = 'd698c8ab-c046-4cf3-bcff-3801700dc116';
async function lifecycle(base, token) {
  const payload = { name: 'synthetic', actor_id: 'test-actor', scopes: ['read'], ttl: '3600s', request_id: requestId };
  const first = await post(base, issued, payload, token); assert.equal(first.status, 201); assert.ok(first.body.secret); const oldId = first.body.issued_api_key.key_id; assert.equal(first.location, `${issued}/${oldId}`);
  const replay = await post(base, issued, payload, token); assert.equal(replay.status, 201, JSON.stringify(replay.body)); assert.equal(replay.body.issued_api_key.key_id, oldId); assert.ok(!replay.body.secret);
  const valid = await post(base, verify, { credential: first.body.secret }, token); assert.equal(valid.body.is_valid, true); assert.equal(valid.body.actor_id, 'test-actor'); assert.deepEqual(valid.body.scopes, ['read']);
  const rotated = await post(base, `${issued}/${oldId}:rotate`, {}, token); assert.equal(rotated.status, 201); assert.ok(rotated.body.secret); const newId = rotated.body.issued_api_key.key_id; assert.notEqual(newId, oldId); assert.equal(rotated.location, `${issued}/${newId}`); assert.equal(rotated.body.old_issued_api_key.key_id, oldId);
  const old = await post(base, verify, { credential: first.body.secret }, token); assert.equal(old.body.is_valid, false); assert.equal(old.body.error_code, 'VERIFICATION_ERROR_REVOKED');
  const warm = await post(base, verify, { credential: rotated.body.secret }, token); assert.equal(warm.body.is_valid, true);
  const revoked = await post(base, `${issued}/${newId}:revoke`, {}, token); assert.equal(revoked.status, 204);
  const denied = await Promise.all(Array.from({ length: 16 }, () => post(base, verify, { credential: rotated.body.secret }, token)));
  for (const r of denied) { assert.equal(r.body.is_valid, false); assert.equal(r.body.error_code, 'VERIFICATION_ERROR_REVOKED'); }
  const again = await post(base, `${issued}/${newId}:revoke`, {}, token);
  return { statuses: [first.status, replay.status, valid.status, rotated.status, old.status, warm.status, revoked.status, again.status], shapes: [Object.keys(first.body).sort(), Object.keys(replay.body).sort(), Object.keys(valid.body).sort(), Object.keys(rotated.body).sort(), Object.keys(old.body).sort(), Object.keys(again.body).sort()], revokedSecret: rotated.body.secret };
}
// The persisted status stays active while verification computes expiry synchronously.
async function verifyExpiry(base, token, database) {
  const issue = await post(base, issued, { name: 'expiry', actor_id: 'test-actor', ttl: '5s', request_id: randomUUID() }, token);
  assert.equal(issue.status, 201);
  const keyId = issue.body.issued_api_key.key_id;
  const expires = Date.parse(issue.body.issued_api_key.expire_time);
  assert.ok(Number.isFinite(expires));
  const status = async () => token
    ? (await (await fetch(`${base}/__test/key-status/${keyId}`, { headers: { authorization: `Bearer ${token}` } })).json()).status
    : Number(execFileSync('python3', ['-c', 'import sqlite3, sys; print(sqlite3.connect(sys.argv[1]).execute("SELECT status FROM issued_api_keys WHERE key_id = ?", (sys.argv[2],)).fetchone()[0])', database, keyId], { encoding: 'utf8' }).trim());
  const initialStatus = await status();
  const warm = await post(base, verify, { credential: issue.body.secret }, token);
  assert.equal(warm.body.is_valid, true, 'fixture must verify before expiry');
  const held = token ? await post(base, '/__test/machine-verify', { credential: issue.body.secret }, token) : null;
  if (held) assert.equal(held.body.decision, 'allow');
  // Wait only until the server-provided expiry; no maintenance interval is needed.
  await delay(Math.max(0, expires - Date.now() + 50));
  const expired = await post(base, verify, { credential: issue.body.secret }, token);
  assert.equal(expired.body.is_valid, false);
  assert.equal(expired.body.error_code, 'VERIFICATION_ERROR_EXPIRED');
  if (held) assert.deepEqual((await post(base, '/__test/machine-generation', held.body, token)).body, { decision: 'deny' });
  assert.equal(await status(), initialStatus, 'expiry must not require a stored status transition');
}

// Characterize the pinned implementation before introducing MaPi-specific replay rules.
// Discarding an observed success models a committed response that the caller loses.
async function ambiguousReplies(base, token) {
  const payload = { name: 'ambiguous', actor_id: 'test-actor', scopes: ['read'], ttl: '3600s', request_id: randomUUID() };
  const first = await post(base, issued, payload, token);
  assert.equal(first.status, 201);
  const keyId = first.body.issued_api_key.key_id;
  assert.ok(first.body.secret);
  const recovered = await post(base, issued, payload, token);
  assert.equal(recovered.status, 201);
  assert.equal(recovered.body.issued_api_key.key_id, keyId);
  assert.equal(recovered.location, first.location);
  assert.ok(!recovered.body.secret);
  // Upstream currently returns the original receipt even when the request body changes.
  // This is a measured compatibility gap, not the requested MaPi conflict rule.
  const changed = await post(base, issued, { ...payload, name: 'different' }, token);
  assert.equal(changed.status, 201);
  assert.equal(changed.body.issued_api_key.key_id, keyId);
  assert.ok(!changed.body.secret);
  const warm = await post(base, verify, { credential: first.body.secret }, token);
  assert.equal(warm.body.is_valid, true);
  const countBefore = token ? await (await fetch(base + '/__test/key-count', { headers: { authorization: `Bearer ${token}` } })).json() : null;
  const rotations = await Promise.all([post(base, `${issued}/${keyId}:rotate`, {}, token), post(base, `${issued}/${keyId}:rotate`, {}, token)]);
  const successes = rotations.filter(r => r.status === 201);
  assert.equal(successes.length, 1, JSON.stringify(rotations.map(r => r.status)));
  const successor = successes[0];
  assert.ok(successor.body.secret);
  assert.equal((await post(base, verify, { credential: first.body.secret }, token)).body.is_valid, false);
  assert.equal((await post(base, verify, { credential: successor.body.secret }, token)).body.is_valid, true);
  // A retry after the successful response is discarded must not create a second successor.
  const rotationRetry = await post(base, `${issued}/${keyId}:rotate`, {}, token);
  assert.notEqual(rotationRetry.status, 201);
  assert.ok(!rotationRetry.body.secret);
  if (countBefore) {
    const countAfter = await (await fetch(base + '/__test/key-count', { headers: { authorization: `Bearer ${token}` } })).json();
    assert.equal(countAfter.count, countBefore.count + 1);
  }
  const revoke = await post(base, `${issued}/${successor.body.issued_api_key.key_id}:revoke`, {}, token);
  assert.equal(revoke.status, 204);
  const revokeRetry = await post(base, `${issued}/${successor.body.issued_api_key.key_id}:revoke`, {}, token);
  assert.equal(revokeRetry.status, 409);
  assert.equal((await post(base, verify, { credential: successor.body.secret }, token)).body.is_valid, false);
  return { rotationStatuses: rotations.map(r => r.status).sort(), rotationRetry: rotationRetry.status, revokeRetry: revokeRetry.status };
}
try {
  const configSource = await readFile(resolve(work, 'oracle/deployments/docker/config/config.oss.yaml'), 'utf8');
  const nativePorts = [await port(), await port()];
  for (let i = 0; i < 2; i++) {
    const database = resolve(temp, `native-${i}.db`), config = resolve(temp, `native-${i}.yaml`);
    const content = configSource.replaceAll('host: "0.0.0.0"', 'host: "127.0.0.1"').replace('level: "info"', 'level: "error"').replace('port: 4420', `port: ${nativePorts[i]}`).replace('port: 4422', `port: ${await port()}`).replace('sqlite3:///var/lib/talos/talos.db?_journal_mode=WAL', `sqlite3://${database}`).replace('docker-compose-hmac-secret-minimum-32-chars-long', hmac).replace('enabled: true\n  service_name:', 'enabled: false\n  service_name:');
    await writeFile(config, content);
    execFileSync(resolve(work, 'talos'), ['migrate', 'up', '--database', `sqlite3://${database}`], { stdio: 'inherit' });
    const server = run(resolve(work, 'talos'), ['serve', '--config', config]);
    await ready(`http://127.0.0.1:${nativePorts[i]}/health/alive`, server);
  }
  const workerPort = await port(), inspector = await port(), vars = resolve(temp, 'vars');
  await writeFile(vars, `TALOS_HMAC=${hmac}\nPROJECT_A_TOKEN=${tokenA}\nPROJECT_B_TOKEN=${tokenB}\nTALOS_TEST=1\nTALOS_LAST_USED=1\nADMIN_A1_TOKEN=${adminA1}\nADMIN_A2_TOKEN=${adminA2}\nADMIN_B2_TOKEN=${adminB2}\n`);
  const workerArgs = ['node_modules/wrangler/bin/wrangler.js', 'dev', '--local', '--config', 'src/experiments/talos-poc/wrangler.jsonc', '--env-file', vars, '--ip', '127.0.0.1', '--port', String(workerPort), '--inspector-port', String(inspector), '--persist-to', resolve(temp, 'state')];
  const env = { WRANGLER_LOG_PATH: resolve(temp, 'wrangler.log'), WRANGLER_SEND_METRICS: 'false' };
  let worker = run(process.execPath, workerArgs, env), workerBase = `http://127.0.0.1:${workerPort}`;
  await ready(workerBase, worker);
  const machineVerify = async (credential, token = tokenA) => (await post(workerBase, '/__test/machine-verify', { credential }, token)).body;
  const generationCheck = async (claims, token = tokenA) => (await post(workerBase, '/__test/machine-generation', claims, token)).body;
  const changes = async (token = tokenA) => (await (await fetch(workerBase + '/__test/storage-changes', { headers: { authorization: `Bearer ${token}` } })).json());
  const machineDenied = { decision: 'deny' };
  const unavailable = { decision: 'unavailable' };
  const storageSnapshot = async token => (await (await fetch(workerBase + '/__test/cold-storage', { headers: { authorization: `Bearer ${token}` } })).json());
  const beforeCold = await storageSnapshot(tokenB);
  console.log('Cold machine storage baseline:', JSON.stringify({schemaObjects:beforeCold.schema.map(({name,type})=>({name,type})),changes:beforeCold.changes,alarm:beforeCold.alarm,lastUsedSchedules:beforeCold.lastUsedSchedules}));
  const coldKeyId = '00000000-0000-4000-8000-000000000000';
  assert.deepEqual(await machineVerify('', tokenB), machineDenied);
  assert.deepEqual(await machineVerify('arbitrary-unissued-credential', tokenB), machineDenied);
  assert.deepEqual(await generationCheck({ keyId: 'malformed', generation: 'synthetic' }, tokenB), machineDenied);
  assert.deepEqual(await generationCheck({ keyId: coldKeyId, generation: 'synthetic' }, tokenB), unavailable);
  assert.deepEqual(await storageSnapshot(tokenB), beforeCold, 'cold denial and generation checks must not write schema, rows, or alarms');
  const machinePayload = { name: 'machine', actor_id: 'machine-actor', scopes: ['project:read'], ttl: '3600s', metadata: { private: 'omitted' } };
  const machineKey = (await post(workerBase, issued, machinePayload, tokenA)).body;
  assert.deepEqual(await machineVerify(machineKey.secret, tokenB), unavailable);
  assert.deepEqual(await storageSnapshot(tokenB), beforeCold, 'cold foreign verification must not write schema, rows, or alarms');
  assert.equal((await post(workerBase, verify, { credential: 'eyJabc.def.ghi' }, tokenA)).status, 404);
  assert.equal((await post(workerBase, verify, { credential: 'mc_v1_example' }, tokenA)).status, 404);
  for (const credential of ['eyJabc.def.ghi', 'mc_v1_example']) assert.equal((await post(workerBase, verify + '?probe=1', { credential }, tokenA)).status, 404);
  for (const [url, token] of [[`http://127.0.0.1:${nativePorts[1]}`, ''], [workerBase, tokenA]]) {
    execFileSync(resolve(work, 'sdk-probe'), { env: { ...process.env, TALOS_URL: url, TALOS_TOKEN: token }, stdio: 'inherit' });
  }
  // Keep redirects disabled so a rejected write cannot become a canonical write.
  const routeCases = [
    ['POST', issued + '/'],
    ['POST', '/v2alpha1//admin/issuedApiKeys'],
    ['PUT', issued],
    ['DELETE', issued],
    ['POST', '/v2alpha1/admin/not-a-route'],
    ['POST', '/v1/admin/issuedApiKeys'],
  ];
  async function routeMatrix(base, token) {
    const result = [];
    for (const [method, path] of routeCases) {
      const response = await fetch(base + path, { method, headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ name: 'route-probe', actor_id: 'route-probe', ttl: '3600s' }), redirect: 'manual' });
      await response.arrayBuffer();
      result.push({ status: response.status, location: response.headers.get('location') });
    }
    return result;
  }
  const routeCount = async () => (await (await fetch(workerBase + '/__test/key-count', { headers: { authorization: `Bearer ${tokenA}` } })).json()).count;
  const beforeRoutes = await routeCount();
  const nativeRoutes = await routeMatrix(`http://127.0.0.1:${nativePorts[0]}`);
  const workerRoutes = await routeMatrix(workerBase, tokenA);
  assert.equal(await routeCount(), beforeRoutes, 'rejected routes must not create keys');
  assert.deepEqual(nativeRoutes, [
    { status: 404, location: null },
    { status: 307, location: issued },
    { status: 404, location: null },
    { status: 404, location: null },
    { status: 404, location: null },
    { status: 404, location: null },
  ]);
  // W-001 deliberately rejects the native doubled-slash redirect without replay.
  assert.deepEqual(workerRoutes, routeCases.map(() => ({ status: 404, location: null })));
  console.log('Unsupported route matrix (native, Worker):', JSON.stringify(routeCases.map(([method, path], i) => ({ method, path, native: nativeRoutes[i], worker: workerRoutes[i] }))));
  // A stream has no known Content-Length. Neither it nor a declared oversized
  // body may reach the issuer. A valid request exactly at the limit still works.
  const padded = n => JSON.stringify({ name: 'bounded', actor_id: 'bounded', ttl: '3600s' }).padEnd(n);
  const issueBody = body => fetch(workerBase + issued, {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + tokenA },
    body, duplex: 'half', redirect: 'manual',
  });
  for (const body of [padded(16385), new ReadableStream({ start(c) {
    c.enqueue(new TextEncoder().encode(padded(16384)));
    c.enqueue(new Uint8Array([32]));
    c.close();
  } })]) {
    const response = await issueBody(body);
    assert.equal(response.status, 413);
    await response.arrayBuffer();
  }
  assert.equal(await routeCount(), beforeRoutes);
  const atLimit = await issueBody(padded(16384));
  assert.equal(atLimit.status, 201);
  await atLimit.arrayBuffer();
  assert.equal(await routeCount(), beforeRoutes + 1);
  console.log('PASS streamed and declared body limits with no excess key creation');
  const native = await lifecycle(`http://127.0.0.1:${nativePorts[0]}`), candidate = await lifecycle(workerBase, tokenA);
  assert.deepEqual(candidate.statuses, native.statuses);
  assert.deepEqual(candidate.shapes, native.shapes);
  await Promise.all([
    verifyExpiry(`http://127.0.0.1:${nativePorts[0]}`, '', resolve(temp, 'native-0.db')),
    verifyExpiry(workerBase, tokenA),
  ]);
  const nativeAmbiguous = await ambiguousReplies(`http://127.0.0.1:${nativePorts[0]}`);
  const workerAmbiguous = await ambiguousReplies(workerBase, tokenA);
  assert.deepEqual(workerAmbiguous, nativeAmbiguous);
  async function get(base, path, token) {
    const response = await fetch(base + path, { headers: token ? { authorization: `Bearer ${token}` } : {}, redirect: 'manual' });
    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : {} };
  }
  async function inventory(base, token) {
    const created = await post(base, issued, { name: 'inventory-unused', actor_id: 'inventory-actor', scopes: ['read'], ttl: '3600s' }, token);
    assert.equal(created.status, 201);
    const id = created.body.issued_api_key.key_id;
    const detail = await get(base, `${issued}/${id}`, token);
    const list = await get(base, `${issued}?filter=${encodeURIComponent('actor_id="inventory-actor"')}`, token);
    assert.equal(detail.status, 200); assert.equal(list.status, 200);
    assert.equal(detail.body.key_id, id);
    assert.deepEqual(list.body.issued_api_keys.map(key => key.key_id), [id]);
    assert.ok(!JSON.stringify(detail.body).includes(created.body.secret));
    assert.ok(!JSON.stringify(list.body).includes(created.body.secret));
    assert.ok(!detail.body.last_used_time);
    assert.ok(!list.body.issued_api_keys[0].last_used_time);
    assert.equal((await post(base, `${issued}/${id}:revoke`, {}, token)).status, 204);
    const revoked = await get(base, `${issued}?filter=${encodeURIComponent('actor_id="inventory-actor" AND status=KEY_STATUS_REVOKED')}`, token);
    assert.equal(revoked.status, 200);
    assert.deepEqual(revoked.body.issued_api_keys.map(key => key.key_id), [id]);
    const revokedDetail = await get(base, `${issued}/${id}`, token);
    assert.equal(revokedDetail.status, 200);
    assert.equal(revokedDetail.body.key_id, id);
    assert.ok(!JSON.stringify([revoked.body, revokedDetail.body]).includes(created.body.secret));
    assert.deepEqual(Object.keys(revoked.body.issued_api_keys[0]).sort(), Object.keys(revokedDetail.body).sort());
    const invalid = await get(base, `${issued}?filter=${encodeURIComponent('status=KEY_STATUS_ACTIVE')}`, token);
    return { id, invalid: invalid.status, detailFields: Object.keys(detail.body).sort(), listFields: Object.keys(list.body.issued_api_keys[0]).sort() };
  }
  const nativeInventory = await inventory(`http://127.0.0.1:${nativePorts[0]}`);
  const workerInventory = await inventory(workerBase, tokenA);
  assert.equal(workerInventory.invalid, nativeInventory.invalid);
  assert.equal(workerInventory.invalid, 400);
  assert.deepEqual(workerInventory.detailFields, nativeInventory.detailFields);
  assert.deepEqual(workerInventory.listFields, nativeInventory.listFields);
  const empty = await get(workerBase, issued, tokenB);
  assert.equal(empty.status, 200); assert.deepEqual(empty.body.issued_api_keys || [], []); assert.ok(!empty.body.next_page_token);
  const foreignDetail = await get(workerBase, `${issued}/${workerInventory.id}`, tokenB);
  const unknownDetail = await get(workerBase, `${issued}/00000000-0000-4000-8000-000000000000`, tokenB);
  assert.equal(foreignDetail.status, 404);
  assert.deepEqual(foreignDetail, unknownDetail, 'foreign and unknown detail must have the same response');
  const foreignMachineKey = (await post(workerBase, issued, machinePayload, tokenB)).body;
  const machineChanges = await changes();
  const machineStorageBefore = await storageSnapshot(tokenA);
  const beforeRotate = await machineVerify(machineKey.secret);
  assert.equal(typeof beforeRotate.generation, 'string');
  assert.deepEqual(beforeRotate, {
    decision: 'allow', project: 'a', keyId: machineKey.issued_api_key.key_id,
    actorId: 'machine-actor', scopes: ['project:read'], generation: beforeRotate.generation,
  });
  assert.deepEqual(await generationCheck(beforeRotate), { decision: 'allow' });
  assert.deepEqual(await generationCheck({ ...beforeRotate, generation: 'different-generation' }), machineDenied);
  assert.deepEqual(await generationCheck(beforeRotate, tokenB), machineDenied);
  assert.deepEqual(await machineVerify(foreignMachineKey.secret), machineDenied);
  assert.deepEqual(await machineVerify('eyJabc.def.ghi'), machineDenied);
  assert.deepEqual(await machineVerify('arbitrary-unissued-credential'), machineDenied);
  assert.equal((await post(workerBase, '/__test/fail-verification', {}, tokenA)).status, 204);
  assert.deepEqual(await machineVerify(machineKey.secret), unavailable);
  assert.equal(await changes(), machineChanges, 'valid, rejected and failed machine checks must not write');
  assert.deepEqual(await storageSnapshot(tokenA), machineStorageBefore, 'machine checks must not change schema, rows, or alarms');
  const machineRotated = await post(workerBase, `${issued}/${beforeRotate.keyId}:rotate`, {}, tokenA);
  assert.equal(machineRotated.status, 201);
  assert.deepEqual(await generationCheck(beforeRotate), machineDenied);
  const heldMachine = await machineVerify(machineRotated.body.secret);
  assert.equal(heldMachine.decision, 'allow');
  assert.equal((await post(workerBase, `${issued}/${heldMachine.keyId}:revoke`, {}, tokenA)).status, 204);
  assert.deepEqual(await machineVerify(machineRotated.body.secret), machineDenied);
  assert.deepEqual(await generationCheck(heldMachine), machineDenied);
  const activeMachine = await machineVerify(foreignMachineKey.secret, tokenB);
  assert.equal(activeMachine.decision, 'allow');
  async function pages(base, token, nativeDatabase) {
    const actor = `pages-${randomBytes(8).toString('hex')}`;
    const issuedKeys = [];
    for (let i = 0; i < 4; i++) {
      const result = await post(base, issued, { name: 'page', actor_id: actor, scopes: ['read'], ttl: '3600s' }, token);
      assert.equal(result.status, 201);
      issuedKeys.push(result.body);
    }
    const expectedIds = issuedKeys.map(key => key.issued_api_key.key_id).sort().reverse();
    // The highest key ID is the oldest. Pagination must follow ID, not creation time.
    if (token) {
      assert.equal((await post(base, '/__test/inventory-order', { keyIds: expectedIds }, token)).status, 204);
    } else {
      execFileSync('python3', ['-c', `
import sqlite3, sys
with sqlite3.connect(sys.argv[1]) as db:
    db.executemany("UPDATE issued_api_keys SET created_at = ? WHERE key_id = ?",
                   [(f"2026-01-0{index + 1}T00:00:00Z", key_id) for index, key_id in enumerate(sys.argv[2:])])
`, nativeDatabase, ...expectedIds]);
    }
    const filter = `actor_id="${actor}" AND status=KEY_STATUS_ACTIVE`;
    const query = `?page_size=2&filter=${encodeURIComponent(filter)}`;
    const first = await get(base, issued + query, token); assert.equal(first.status, 200); assert.equal(first.body.issued_api_keys.length, 2); assert.ok(first.body.next_page_token);
    const second = await get(base, issued + query + `&page_token=${encodeURIComponent(first.body.next_page_token)}`, token); assert.equal(second.status, 200); assert.equal(second.body.issued_api_keys.length, 2); assert.ok(!second.body.next_page_token);
    const list = [...first.body.issued_api_keys, ...second.body.issued_api_keys];
    assert.deepEqual(list.map(key => key.key_id), expectedIds);
    assert.deepEqual(list.map(key => Date.parse(key.create_time)), [1, 2, 3, 4].map(day => Date.UTC(2026, 0, day)));
    for (const key of issuedKeys) assert.ok(!JSON.stringify([first.body, second.body]).includes(key.secret));
    return { token: first.body.next_page_token, query, actor, expectedIds };
  }
  await pages(`http://127.0.0.1:${nativePorts[0]}`, undefined, resolve(temp, 'native-0.db'));
  const page = await pages(workerBase, tokenA);
  // A foreign key deliberately shares the same actor and active-status filter.
  const foreign = await post(workerBase, issued, { name: 'foreign-page-marker', actor_id: page.actor, scopes: ['read'], ttl: '3600s', metadata: { marker: 'foreign-inventory-marker' } }, tokenB);
  assert.equal(foreign.status, 201);
  const foreignId = foreign.body.issued_api_key.key_id;
  const beforeInventoryA = await storageSnapshot(tokenA), beforeInventoryB = await storageSnapshot(tokenB);
  const scopedFirst = await get(workerBase, issued + page.query, tokenA);
  const scopedSecond = await get(workerBase, issued + page.query + `&page_token=${encodeURIComponent(scopedFirst.body.next_page_token)}`, tokenA);
  assert.equal(scopedFirst.status, 200); assert.equal(scopedSecond.status, 200);
  assert.ok(scopedFirst.body.next_page_token); assert.ok(!scopedSecond.body.next_page_token);
  assert.deepEqual([...scopedFirst.body.issued_api_keys, ...scopedSecond.body.issued_api_keys].map(key => key.key_id), page.expectedIds);
  const scopedText = JSON.stringify([scopedFirst.body, scopedSecond.body]);
  for (const value of [foreignId, foreign.body.secret, 'foreign-page-marker', 'foreign-inventory-marker']) assert.ok(!scopedText.includes(value));
  const foreignPage = await get(workerBase, issued + page.query, tokenB);
  assert.equal(foreignPage.status, 200); assert.deepEqual(foreignPage.body.issued_api_keys.map(key => key.key_id), [foreignId]);
  assert.ok(!foreignPage.body.next_page_token); assert.ok(!JSON.stringify(foreignPage.body).includes(foreign.body.secret));
  assert.equal(foreignPage.body.issued_api_keys[0].name, 'foreign-page-marker');
  assert.equal(foreignPage.body.issued_api_keys[0].metadata?.marker, 'foreign-inventory-marker');
  assert.equal((await get(workerBase, issued + page.query + `&page_token=${encodeURIComponent(page.token)}`, tokenB)).status, 400);
  assert.equal((await get(workerBase, issued + `?filter=${encodeURIComponent('actor_id="other" AND status=KEY_STATUS_ACTIVE')}&page_token=${encodeURIComponent(page.token)}`, tokenA)).status, 400);
  const changedStatus = encodeURIComponent(`actor_id="${page.actor}" AND status=KEY_STATUS_REVOKED`);
  assert.equal((await get(workerBase, issued + `?filter=${changedStatus}`, tokenA)).status, 200);
  assert.equal((await get(workerBase, issued + `?filter=${changedStatus}&page_token=${encodeURIComponent(page.token)}`, tokenA)).status, 400);
  const tampered = page.token.slice(0, -2) + (page.token.endsWith('AA') ? 'BB' : 'AA');
  assert.equal((await get(workerBase, issued + page.query + `&page_token=${encodeURIComponent(tampered)}`, tokenA)).status, 400);
  assert.deepEqual(await storageSnapshot(tokenA), beforeInventoryA, 'pagination and cursor reads must not mutate project A');
  assert.deepEqual(await storageSnapshot(tokenB), beforeInventoryB, 'pagination and cursor reads must not mutate project B');
  const wrongProject = await post(workerBase, '/__test/wrong-project', {}, adminA1);
  assert.equal(wrongProject.status, 200);
  assert.deepEqual(wrongProject.body, { issue: 403, rotate: 403, receipt: null });
  // Private RPC is reached only through the local synthetic identity adapter.
  async function owned(payload, token, principal) {
    const r = await fetch(workerBase + issued, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token === tokenB ? adminB2 : principal === 'synthetic-admin-two' ? adminA2 : adminA1}` }, body: JSON.stringify(payload) });
    return { status: r.status, body: await r.json(), location: r.headers.get('location') };
  }
  // Only local test hooks can inspect the scoped durable audit; no HTTP export is mounted by the service.
  const audit = async () => (await get(workerBase, '/__test/audit', tokenA)).body;
  const beforeAudit = await audit();
  const auditPayload = { name: 'audit-fixture', actor_id: 'synthetic-marker', ttl: '3600s', request_id: randomUUID() };
  const auditIssued = await owned(auditPayload, tokenA, 'synthetic-admin-one');
  assert.equal(auditIssued.status, 201);
  const auditId = auditIssued.body.issued_api_key.key_id;
  const auditReplay = await owned(auditPayload, tokenA, 'synthetic-admin-one');
  assert.equal(auditReplay.status, 201); assert.ok(!auditReplay.body.secret);
  assert.equal((await owned(auditPayload, tokenA, 'synthetic-admin-two')).status, 409);
  const noRequestId = await owned({ name: 'no-request-id', actor_id: 'synthetic-marker', ttl: '3600s' }, tokenA, 'synthetic-admin-one');
  assert.equal(noRequestId.status, 201);
  const auditRotation = await post(workerBase, `${issued}/${auditId}:rotate`, {}, adminA1);
  assert.equal(auditRotation.status, 201);
  const auditSuccessor = auditRotation.body.issued_api_key.key_id;
  assert.equal((await post(workerBase, `${issued}/${auditId}:rotate`, {}, adminA1)).status, 409);
  assert.equal((await post(workerBase, `${issued}/${auditSuccessor}:revoke`, {}, adminA1)).status, 204);
  assert.equal((await post(workerBase, `${issued}/${auditSuccessor}:revoke`, {}, adminA1)).status, 409);
  const committedAudit = await audit();
  assert.deepEqual(committedAudit.slice(beforeAudit.length), [
    { operation: 'issue', principal: 'synthetic-admin-one', key_id: auditId, successor: null },
    { operation: 'issue', principal: 'synthetic-admin-one', key_id: noRequestId.body.issued_api_key.key_id, successor: null },
    { operation: 'rotate', principal: 'synthetic-admin-one', key_id: auditId, successor: auditSuccessor },
    { operation: 'revoke', principal: 'synthetic-admin-one', key_id: auditSuccessor, successor: null },
  ]);
  assert.ok(!JSON.stringify(committedAudit).includes(auditIssued.body.secret));
  assert.ok(!JSON.stringify(committedAudit).includes(auditRotation.body.secret));
  const auditRollbackSource = await owned({ ...auditPayload, request_id: randomUUID() }, tokenA, 'synthetic-admin-one');
  const auditRollbackId = auditRollbackSource.body.issued_api_key.key_id;
  const beforeAuditFailure = await audit();
  const beforeAuditFailureKeys = (await get(workerBase, '/__test/key-count', tokenA)).body;
  for (const [path, payload] of [[issued, { ...auditPayload, request_id: randomUUID() }], [`${issued}/${auditRollbackId}:rotate`, {}], [`${issued}/${auditRollbackId}:revoke`, {}]]) {
    assert.equal((await post(workerBase, '/__test/fail-audit', {}, tokenA)).status, 204);
    const failed = await fetch(workerBase + path, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${adminA1}` }, body: JSON.stringify(payload) });
    assert.equal(failed.status, 500);
    assert.deepEqual(await audit(), beforeAuditFailure);
    assert.deepEqual((await get(workerBase, '/__test/key-count', tokenA)).body, beforeAuditFailureKeys);
    assert.equal((await post(workerBase, verify, { credential: auditRollbackSource.body.secret }, tokenA)).body.is_valid, true);
  }
  const auditBeforeRestart = await audit();
  const ownedPayload = { name: 'owned', actor_id: 'key-metadata', ttl: '3600s', request_id: randomUUID() };
  const ownFirst = await owned(ownedPayload, tokenA, 'synthetic-admin-one');
  assert.equal(ownFirst.status, 201); assert.ok(ownFirst.body.secret);
  const ownReplay = await owned({ ...ownedPayload, ttl: '3600.000s', scopes: [] }, tokenA, 'synthetic-admin-one');
  assert.equal(ownReplay.status, 201); assert.equal(ownReplay.location, ownFirst.location); assert.equal(ownReplay.body.issued_api_key.key_id, ownFirst.body.issued_api_key.key_id); assert.ok(!ownReplay.body.secret);
  assert.equal((await owned(ownedPayload, tokenA, 'synthetic-admin-two')).status, 409);
  assert.equal((await owned({ ...ownedPayload, name: 'changed' }, tokenA, 'synthetic-admin-one')).status, 409);
  assert.equal((await post(workerBase, issued, ownedPayload, tokenA)).status, 409);
  assert.equal((await post(workerBase, issued + '?probe=1', ownedPayload, tokenA)).status, 409);
  // The gateway ignores unknown fields and accepts human-friendly duration strings.
  const gatewayEquivalent = { ...ownedPayload, ttl: '1h', ignored_by_gateway: 'ignored' };
  const gatewayReplay = await owned(gatewayEquivalent, tokenA, 'synthetic-admin-one');
  assert.equal(gatewayReplay.status, 201); assert.equal(gatewayReplay.body.issued_api_key.key_id, ownFirst.body.issued_api_key.key_id); assert.ok(!gatewayReplay.body.secret);
  assert.equal((await owned(gatewayEquivalent, tokenA, 'synthetic-admin-two')).status, 409);
  assert.equal((await post(workerBase, issued, gatewayEquivalent, tokenA)).status, 409);
  const invalidOwned = { ...ownedPayload, ttl: '1h', name: '' };
  assert.equal((await post(workerBase, issued, invalidOwned, tokenA)).status, 409);
  assert.equal((await owned(invalidOwned, tokenA, 'synthetic-admin-one')).status, 409);
  const invalidUnowned = { ...invalidOwned, request_id: randomUUID() };
  const nativeInvalid = await post(`http://127.0.0.1:${nativePorts[0]}`, issued, invalidUnowned);
  const legacyInvalid = await post(workerBase, issued, invalidUnowned, tokenA);
  const rpcInvalid = await owned(invalidUnowned, tokenA, 'synthetic-admin-one');
  assert.equal(legacyInvalid.status, nativeInvalid.status); assert.equal(rpcInvalid.status, nativeInvalid.status);
  assert.equal(legacyInvalid.status, 400);

  const ownOtherProject = await owned(ownedPayload, tokenB, 'synthetic-admin-two');
  assert.equal(ownOtherProject.status, 201); assert.notEqual(ownOtherProject.body.issued_api_key.key_id, ownFirst.body.issued_api_key.key_id);
  const racePayload = { ...ownedPayload, request_id: randomUUID() };
  const race = await Promise.all([owned(racePayload, tokenA, 'synthetic-admin-one'), owned(racePayload, tokenA, 'synthetic-admin-one')]);
  assert.deepEqual(race.map(r => r.status), [201, 201]); assert.equal(race.filter(r => r.body.secret).length, 1); assert.equal(race[0].body.issued_api_key.key_id, race[1].body.issued_api_key.key_id);
  const expiryPayload = { ...ownedPayload, ttl: '1s', request_id: randomUUID() };
  const expiryFirst = await owned(expiryPayload, tokenA, 'synthetic-admin-one'); assert.equal(expiryFirst.status, 201);
  await delay(Math.max(0, Date.parse(expiryFirst.body.issued_api_key.expire_time) - Date.now() + 50));
  const expiryReplay = await owned(expiryPayload, tokenA, 'synthetic-admin-one');
  assert.equal(expiryReplay.status, 201); assert.equal(expiryReplay.body.issued_api_key.key_id, expiryFirst.body.issued_api_key.key_id); assert.ok(!expiryReplay.body.secret);
  const failurePayload = { ...ownedPayload, request_id: randomUUID() };
  const beforeFailure = await (await fetch(workerBase + '/__test/key-count', { headers: { authorization: `Bearer ${tokenA}` } })).json();
  assert.equal((await post(workerBase, '/__test/fail-receipt', {}, tokenA)).status, 204);
  const failed = await fetch(workerBase + issued, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${adminA1}` }, body: JSON.stringify(failurePayload) });
  assert.equal(failed.status, 500);
  assert.deepEqual(await (await fetch(workerBase + '/__test/key-count', { headers: { authorization: `Bearer ${tokenA}` } })).json(), beforeFailure);
  assert.equal((await owned(failurePayload, tokenA, 'synthetic-admin-one')).status, 201);
  const oldPayload = { ...ownedPayload, request_id: randomUUID() };
  assert.equal((await post(workerBase, issued, oldPayload, tokenA)).status, 201);
  assert.equal((await owned(oldPayload, tokenA, 'synthetic-admin-one')).status, 409);
  // Race two authorized rotations; only the winner may emit a secret.
  const rotateSource = await owned({ ...ownedPayload, request_id: randomUUID() }, tokenA, 'synthetic-admin-one');
  const predecessor = rotateSource.body.issued_api_key.key_id;
  const rotations = await Promise.all([post(workerBase, `${issued}/${predecessor}:rotate`, {}, adminA1), post(workerBase, `${issued}/${predecessor}:rotate`, {}, adminA1)]);
  assert.equal(rotations.filter(r => r.status === 201).length, 1);
  assert.equal(rotations.filter(r => r.status === 409).length, 1);
  assert.equal(rotations.filter(r => r.body.secret).length, 1);
  const winner = rotations.find(r => r.status === 201);
  assert.equal((await post(workerBase, verify, { credential: rotateSource.body.secret }, tokenA)).body.is_valid, false);
  assert.equal((await post(workerBase, verify, { credential: winner.body.secret }, tokenA)).body.is_valid, true);
  async function receipt(id, token) { const r = await fetch(`${workerBase}/__test/rotation-receipt/${id}`, { headers: { authorization: `Bearer ${token}` } }); return { status: r.status, body: r.status === 200 ? await r.json() : null }; }
  const rotationReceipt = await receipt(predecessor, adminA1);
  assert.deepEqual(rotationReceipt, { status: 200, body: { predecessor, successor: winner.body.issued_api_key.key_id } });
  assert.equal((await receipt(predecessor, adminA2)).status, 404);
  assert.equal((await receipt(predecessor, adminB2)).status, 404);
  assert.equal((await receipt(predecessor, tokenA)).status, 404);
  assert.notEqual((await post(workerBase, `${issued}/${predecessor}:rotate`, {}, adminA1)).status, 201);

  // Inject a receipt write failure after rotation and prove both writes rolled back.
  const rollbackSource = await owned({ ...ownedPayload, request_id: randomUUID() }, tokenA, 'synthetic-admin-one');
  const rollbackId = rollbackSource.body.issued_api_key.key_id;
  const beforeRotationFailure = await (await fetch(workerBase + '/__test/key-count', { headers: { authorization: `Bearer ${tokenA}` } })).json();
  assert.equal((await post(workerBase, '/__test/fail-receipt', {}, tokenA)).status, 204);
  const rotationFailure = await fetch(workerBase + `${issued}/${rollbackId}:rotate`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${adminA1}` }, body: '{}' });
  assert.equal(rotationFailure.status, 500);
  assert.deepEqual(await (await fetch(workerBase + '/__test/key-count', { headers: { authorization: `Bearer ${tokenA}` } })).json(), beforeRotationFailure);
  assert.equal((await receipt(rollbackId, adminA1)).status, 404);
  assert.equal((await post(workerBase, verify, { credential: rollbackSource.body.secret }, tokenA)).body.is_valid, true);
  assert.equal((await post(workerBase, `${issued}/${rollbackId}:rotate`, {}, adminA1)).status, 201);

  // Each proxy exposes only this designated loopback route. It consumes a
  // committed upstream reply and closes the client socket without response bytes.
  async function loseReply(target, payload, token) {
    let outcome;
    const proxy = createHttpServer(async (req, res) => {
      if (req.method !== 'POST' || req.url !== '/__drop-committed-reply') { res.writeHead(404).end(); return; }
      try {
        const chunks = []; for await (const chunk of req) chunks.push(chunk);
        const upstream = await fetch(workerBase + target, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: Buffer.concat(chunks) });
        const body = await upstream.text();
        const keyId = upstream.status === 201 ? JSON.parse(body).issued_api_key?.key_id : undefined;
        outcome = { status: upstream.status, keyId, location: upstream.headers.get('location') };
        res.socket.destroy();
      } catch (error) { res.socket?.destroy(error); }
    });
    await new Promise((resolve, reject) => proxy.listen(0, '127.0.0.1', resolve).once('error', reject));
    try {
      await assert.rejects(fetch(`http://127.0.0.1:${proxy.address().port}/__drop-committed-reply`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) }));
      assert.ok(outcome, 'proxy must receive the committed upstream reply');
      return outcome;
    } finally { await new Promise(resolve => proxy.close(resolve)); }
  }
  const lostIssuePayload = { ...ownedPayload, request_id: randomUUID() };
  const lostIssue = await loseReply(issued, lostIssuePayload, adminA1);
  assert.equal(lostIssue.status, 201); assert.ok(lostIssue.keyId);
  const issueRecovery = await owned(lostIssuePayload, tokenA, 'synthetic-admin-one');
  assert.equal(issueRecovery.status, 201); assert.equal(issueRecovery.body.issued_api_key.key_id, lostIssue.keyId);
  assert.equal(issueRecovery.location, lostIssue.location); assert.ok(!issueRecovery.body.secret);
  assert.equal((await owned(lostIssuePayload, tokenA, 'synthetic-admin-two')).status, 409);

  const lostSource = await owned({ ...ownedPayload, request_id: randomUUID() }, tokenA, 'synthetic-admin-one');
  const lostId = lostSource.body.issued_api_key.key_id;
  const lostRotation = await loseReply(`${issued}/${lostId}:rotate`, {}, adminA1);
  assert.equal(lostRotation.status, 201);
  const lostReceipt = await receipt(lostId, adminA1);
  assert.equal(lostReceipt.status, 200); assert.equal(lostReceipt.body.predecessor, lostId); assert.equal(lostReceipt.body.successor, lostRotation.keyId); assert.deepEqual(Object.keys(lostReceipt.body).sort(), ['predecessor', 'successor']);
  assert.equal((await receipt(lostId, adminA2)).status, 404); assert.equal((await receipt(lostId, adminB2)).status, 404);
  assert.notEqual((await post(workerBase, `${issued}/${lostId}:rotate`, {}, adminA1)).status, 201);
  assert.equal((await post(workerBase, verify, { credential: lostSource.body.secret }, tokenA)).body.is_valid, false);
  const revokeSource = await owned({ ...ownedPayload, request_id: randomUUID() }, tokenA, 'synthetic-admin-one');
  assert.equal(revokeSource.status, 201);
  const revokeId = revokeSource.body.issued_api_key.key_id;
  assert.equal((await post(workerBase, verify, { credential: revokeSource.body.secret }, tokenA)).body.is_valid, true);
  const lostRevoke = await loseReply(`${issued}/${revokeId}:revoke`, {}, tokenA);
  assert.equal(lostRevoke.status, 204);
  const lostRevokeCheck = await post(workerBase, verify, { credential: revokeSource.body.secret }, tokenA);
  assert.equal(lostRevokeCheck.body.is_valid, false);
  assert.equal(lostRevokeCheck.body.error_code, 'VERIFICATION_ERROR_REVOKED');
  assert.equal((await post(workerBase, `${issued}/${revokeId}:revoke`, {}, tokenA)).status, 409);
  const retained = await get(workerBase, `${issued}/${revokeId}`, tokenA); assert.equal(retained.status, 200); assert.equal(retained.body.status, 'KEY_STATUS_REVOKED');
  const other = await post(workerBase, issued, { name: 'synthetic', actor_id: 'test-actor', scopes: ['read'], ttl: '3600s', request_id: requestId }, tokenB); assert.equal(other.status, 201);
  assert.equal((await post(workerBase, verify, { credential: other.body.secret }, tokenA)).body.is_valid, false);
  assert.equal((await post(workerBase, verify, { credential: other.body.secret }, tokenB)).body.is_valid, true);
  const countBefore = await (await fetch(workerBase + '/__test/key-count', { headers: { authorization: `Bearer ${tokenB}` } })).json();
  assert.equal((await post(workerBase, '/__test/fail-rotation', {}, tokenB)).status, 204);
  const failedRotation = await post(workerBase, `${issued}/${other.body.issued_api_key.key_id}:rotate`, {}, tokenB);
  assert.equal(failedRotation.status, 500);
  const countAfter = await (await fetch(workerBase + '/__test/key-count', { headers: { authorization: `Bearer ${tokenB}` } })).json();
  assert.deepEqual(countAfter, countBefore);
  assert.equal((await post(workerBase, verify, { credential: other.body.secret }, tokenB)).body.is_valid, true);

  const maintenanceKeys = [];
  for (const name of ['active', 'revoked', 'missing']) {
    const created = await post(workerBase, issued, { name, actor_id: 'maintenance', scopes: ['read'], ttl: '3600s' }, tokenA);
    assert.equal(created.status, 201);
    maintenanceKeys.push(created.body);
    assert.equal((await post(workerBase, verify, { credential: created.body.secret }, tokenA)).body.is_valid, true);
  }
  const [active, revoked, missing] = maintenanceKeys.map(entry => entry.issued_api_key.key_id);
  const pending = (await get(workerBase, '/__test/pending-last-used', tokenA)).body;
  for (const keyId of [active, revoked, missing]) assert.ok(pending.includes(keyId));
  const scheduleCount = (await post(workerBase, '/__test/fail-last-used-schedule', {}, tokenA)).body;
  for (let attempt = 0; attempt < 2; attempt++) {
    assert.equal((await post(workerBase, verify, { credential: maintenanceKeys[0].secret }, tokenA)).body.is_valid, true);
  }
  assert.equal((await get(workerBase, '/__test/last-used-schedules', tokenA)).body, scheduleCount + 2);
  assert.equal((await post(workerBase, `${issued}/${revoked}:revoke`, {}, tokenA)).status, 204);
  assert.equal((await fetch(`${workerBase}/__test/missing-last-used/${missing}`, {
    method: 'DELETE', headers: { authorization: `Bearer ${tokenA}` },
  })).status, 204);

  await stop(worker); worker = run(process.execPath, workerArgs, env); await ready(workerBase, worker);
  assert.deepEqual(await generationCheck(heldMachine), machineDenied);
  assert.deepEqual(await generationCheck(activeMachine, tokenB), { decision: 'allow' });
  assert.deepEqual(await machineVerify(foreignMachineKey.secret, tokenB), activeMachine);
  assert.deepEqual(await receipt(lostId, adminA1), lostReceipt);
  assert.deepEqual((await audit()).slice(0, auditBeforeRestart.length), auditBeforeRestart);
  const afterRestart = await owned(ownedPayload, tokenA, 'synthetic-admin-one');
  assert.equal(afterRestart.status, 201); assert.equal(afterRestart.body.issued_api_key.key_id, ownFirst.body.issued_api_key.key_id); assert.ok(!afterRestart.body.secret);
  assert.equal((await owned(ownedPayload, tokenA, 'synthetic-admin-two')).status, 409);
  assert.equal((await post(workerBase, verify, { credential: candidate.revokedSecret }, tokenA)).body.is_valid, false);
  assert.equal((await post(workerBase, verify, { credential: other.body.secret }, tokenB)).body.is_valid, true);
  assert.deepEqual((await get(workerBase, '/__test/pending-last-used', tokenA)).body, pending);
  const detail = keyId => get(workerBase, `${issued}/${keyId}`, tokenA);
  const revokedBefore = (await detail(revoked)).body;
  const otherBefore = (await get(workerBase, `${issued}/${other.body.issued_api_key.key_id}`, tokenB)).body;
  assert.ok(!(await detail(active)).body.last_used_time);
  for (let attempt = 0; attempt < 2; attempt++) {
    assert.equal((await post(workerBase, '/__test/flush-last-used', {}, tokenA)).status, 204);
  }
  assert.ok((await detail(active)).body.last_used_time);
  assert.equal(revokedBefore.status, 'KEY_STATUS_REVOKED');
  assert.deepEqual((await detail(revoked)).body, revokedBefore);
  assert.equal((await detail(missing)).status, 404);
  assert.deepEqual((await get(workerBase, `${issued}/${other.body.issued_api_key.key_id}`, tokenB)).body, otherBefore);
  assert.equal((await post(workerBase, verify, { credential: maintenanceKeys[1].secret }, tokenA)).body.error_code, 'VERIFICATION_ERROR_REVOKED');
  console.log('Native and Worker lifecycle, expiry, revocation, isolation, restart, and delayed maintenance fence passed.');
} finally { for (const child of processes.reverse()) await stop(child); await rm(temp, { recursive: true, force: true }); }

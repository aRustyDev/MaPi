import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';

const read = name => readFile(resolve('.mapi/machine-private', name), 'utf8');
const [talosToken, ketoGate, { MAPI_OPERATOR_TOKEN: operator }] = await Promise.all([
  read('talos-loopback.env').then(s => s.trim().split('=')[1]),
  read('keto-loopback.env').then(s => s.trim().split('=')[1]),
  read('owner.json').then(text => {
    try { return JSON.parse(text); }
    catch { throw Error('Invalid private owner configuration'); }
  }),
]);
assert.ok([talosToken, ketoGate].every(value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)), 'invalid localhost fixture credentials');
assert.ok(typeof operator === 'string' && /^[A-Za-z0-9_-]{43}$/.test(operator), 'invalid localhost operator credential');
const ports = { app: 8787, talos: 8791, keto: 8792 };
async function call(service, path, options) {
  return fetch(`http://127.0.0.1:${ports[service]}${path}`, {
    ...options, redirect: 'manual', signal: AbortSignal.timeout(25000),
  });
}
const machinePath = '/_mapi/machine/project/status';
const machine = (project, token, extra = {}) => call('app', '/' + 'ab'[project] + machinePath, {
  headers: { ...(token ? { authorization: 'Bearer ' + token } : {}), ...extra },
});
async function key(operation, input) {
  const res = await call('talos', '/' + operation, {
    method: 'POST', body: JSON.stringify(input),
    headers: { authorization: 'Bearer ' + talosToken, 'content-type': 'application/json' },
  });
  if (res.status !== 201) return { status: res.status, body: {} };
  try { return { status: 201, body: await res.json() }; }
  catch { throw Error('Invalid private Talos control response'); }
}
async function grant(project, enabled) {
  const res = await call('keto', '/fixture/grant', {
    method: 'POST', body: JSON.stringify({ index: project, grant: enabled }),
    headers: { 'x-fixture-gate': ketoGate, 'content-type': 'application/json' },
  });
  assert.ok(res.ok, 'scoped graph grant control failed');
}
const issued = [];
const issueIntents = [];
let rotationInDoubt = false;
const ensureMint = (reply, project) => {
  assert.equal(reply.status, 201, 'synthetic issue or rotation');
  const { secret, keyId } = reply.body;
  if (typeof keyId === 'string') issued.push({ project, keyId });
  assert.equal(typeof keyId, 'string');
  assert.ok(typeof secret === 'string' && /^[A-Za-z0-9_-]{1,4096}$/.test(secret), 'invalid issued credential format');
  return { secret, keyId };
};
async function issue(input) {
  const intent = { input, resolved: false };
  issueIntents.push(intent);
  const reply = await key('issue', input);
  const result = ensureMint(reply, input.fixture);
  intent.resolved = true;
  return result;
}
const equal = async (promise, status, label) => assert.equal((await promise).status, status, label);
try {
  await equal(call('app', '/ready'), 204, 'localhost composition relay');
  for (const project of [0, 1]) {
    await equal(call('app', '/' + 'ab'[project] + '/_mapi/admin/status', {
      headers: { authorization: 'Bearer ' + operator },
    }), 200, 'target operator preflight');
  }
  const requestId = randomUUID();
  const primaries = [];
  for (const project of [0, 1]) {
    await grant(project, true);
    primaries[project] = await issue({ fixture: project, kind: 'allowed', requestId });
  }
  for (const project of [0, 1]) {
    const payload = { fixture: project, kind: 'allowed', requestId };
    const primary = primaries[project];
    const replay = await key('issue', payload);
    assert.equal(replay.status, 201, 'replay status');
    assert.ok(replay.body.keyId === primary.keyId && !('secret' in replay.body), 'replay fields');
    assert.equal((await key('issue', { ...payload, kind: 'wrong-scope' })).status, 409, 'changed replay conflict');
    await equal(machine(project, primary.secret), 200, 'same-project scoped key with permission');
    await equal(machine(1 - project, primary.secret), 401, 'foreign project rejected');
    await equal(machine(project, primary.secret, { cookie: 'synthetic=marker' }), 400, 'mixed credentials rejected');
    await equal(machine(project, ''), 401, 'missing key rejected');
    await equal(machine(project, 'synthetic-invalid'), 401, 'invalid key rejected');
    const limited = await issue({ fixture: project, kind: 'wrong-scope', requestId: randomUUID() });
    await equal(machine(project, limited.secret), 403, 'wrong route scope rejected');
    const ungranted = await issue({ fixture: project, kind: 'ungranted', requestId: randomUUID() });
    await equal(machine(project, ungranted.secret), 403, 'ungranted actor rejected');
    const adminPath = '/' + 'ab'[project] + '/_mapi/admin/status';
    await equal(call('app', adminPath, { headers: { authorization: 'Bearer ' + primary.secret } }), 404, 'machine key on admin path');
    await equal(call('app', adminPath, { headers: { authorization: 'Bearer ' + operator } }), 200, 'operator status path');
    try {
      await grant(project, false);
      await equal(machine(project, primary.secret), 403, 'fresh denial after permission revoke');
    } finally {
      await grant(project, true);
    }
    await equal(machine(project, primary.secret), 200, 'permission restoration positive control');

    rotationInDoubt = true;
    const next = ensureMint(await key('rotate', { fixture: project, keyId: primary.keyId }), project);
    rotationInDoubt = false;
    await equal(machine(project, primary.secret), 401, 'predecessor rejected immediately');
    await equal(machine(project, next.secret), 200, 'successor authorized');
    assert.equal((await key('revoke', { fixture: project, keyId: next.keyId })).status, 204, 'revoke receipt');
    for (let n = 0; n < 6; n++) await equal(machine(project, next.secret), 401, 'fresh post-revoke denial');
    console.log('One isolated synthetic project passed hosted machine, permission and operator smoke.');
  }
} finally {
  let cleanupFailures = 0;
  for (const { input, resolved } of issueIntents) {
    if (resolved) continue;
    try {
      const replay = await key('issue', input);
      if (replay.status !== 201 || typeof replay.body.keyId !== 'string') cleanupFailures++;
      else issued.push({ project: input.fixture, keyId: replay.body.keyId });
    } catch { cleanupFailures++; }
  }
  const retired = new Set();
  for (const { project, keyId } of issued) {
    const identity = `${project}:${keyId}`;
    if (retired.has(identity)) continue;
    retired.add(identity);
    try {
      const res = await key('revoke', { fixture: project, keyId });
      if (![204, 409].includes(res.status)) cleanupFailures++;
    } catch { cleanupFailures++; }
  }
  if (rotationInDoubt) console.error('A rotation may have committed without a visible successor. Reconcile the scoped receipt.');
  assert.equal(cleanupFailures, 0, 'retire all acknowledged or reconciled disposable keys');
  assert.equal(rotationInDoubt, false, 'unresolved rotation outcome');
}
console.log('Both private MaPi projects passed the hosted machine smoke and disposable keys were retired.');

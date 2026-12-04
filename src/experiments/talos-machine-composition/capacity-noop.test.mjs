import { test } from 'node:test';
import assert from 'node:assert/strict';
import { capacityNoop } from './capacity-noop.mjs';
import { capacityEvidence } from './capacity-evidence.mjs';

const env = { MAPI_LOCAL_TEST: '1', MAPI_CAPACITY_NOOP: '1', MAPI_OPERATOR_TOKEN: 'fixture-token' };
const url = 'http://localhost:1234/_mapi/machine/project/status';
const headers = { authorization: 'Bearer synthetic-key', 'x-capacity-noop': '1', 'x-fixture-token': 'fixture-token' };
const request = (overrides = {}) => new Request(overrides.url ?? url, { method: overrides.method ?? 'GET', headers: overrides.headers ?? headers });

test('control requires explicit marker, local enablement and fixture authentication', async () => {
  assert.equal(capacityNoop(request({ headers: { authorization: headers.authorization } }), env), null);
  for (const badEnv of [{ ...env, MAPI_LOCAL_TEST: '0' }, { ...env, MAPI_CAPACITY_NOOP: '0' }, { ...env, MAPI_OPERATOR_TOKEN: '' }]) {
    assert.equal(capacityNoop(request(), badEnv).status, 404);
  }
  for (const badRequest of [
    request({ headers: { ...headers, 'x-fixture-token': 'wrong' } }),
    request({ headers: { ...headers, authorization: 'Basic bad' } }),
    request({ headers: { ...headers, 'x-capacity-noop': '0' } }),
    request({ method: 'POST' }), request({ url: `${url}?x=1` }), request({ url: 'http://localhost:1234/other' }),
  ]) assert.equal(capacityNoop(badRequest, env).status, 404);
  for (const host of ['localhost:1234', 'localhost:1235']) {
    const response = capacityNoop(request({ url: `http://${host}/_mapi/machine/project/status` }), env);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ready: true });
  }
});

test('control requires unchanged owner and registry, including no owner starts', () => {
  const initial = { owner: { bootId: 'owner', handlerStarts: 3, changes: 2, auditEvents: 1 }, registry: { bootId: 'registry', changes: 2 } };
  assert.deepEqual(capacityEvidence(initial, structuredClone(initial), 0), { stableStateAndExpectedStarts: true, starts: 0, changes: 0, auditEvents: 0 });
  const started = structuredClone(initial); started.owner.handlerStarts++;
  assert.equal(capacityEvidence(initial, started, 0).stableStateAndExpectedStarts, false);
  assert.equal(capacityEvidence(initial, started, 1).stableStateAndExpectedStarts, true);
  const changed = structuredClone(initial); changed.registry.changes++;
  assert.equal(capacityEvidence(initial, changed, 0).stableStateAndExpectedStarts, false);
  const rebooted = structuredClone(initial); rebooted.owner.bootId = 'new';
  assert.equal(capacityEvidence(initial, rebooted, 0).starts, null);
  assert.equal(capacityEvidence(initial, rebooted, 0).stableStateAndExpectedStarts, false);
});

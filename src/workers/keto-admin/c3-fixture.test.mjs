import test from 'node:test';
import assert from 'node:assert/strict';
import { timingSafeEqual } from 'node:crypto';
import { assertC3Scope, c3MemberIds } from './c3-fixture.mjs';
import { c3Evaluate } from './c3-evaluator.mjs';
import control from './c3-fixture-control.mjs';
import relay from './c3-smoke-proxy.mjs';

crypto.subtle.timingSafeEqual ??= timingSafeEqual;
const origin = `https://a-${'1'.repeat(32)}.keto-admin.invalid`;
const project = 'proj_c3_fixture';
const user = 'user_c3_outage';
const route = { origin, projectId: project, objectName: 'c3', generation: 1 };
const ownerToken = 'a'.repeat(64);
const operatorToken = 'b'.repeat(64);
const scoped = { MAPI_C3_FIXTURE_ENABLED: '1', MAPI_C3_FIXTURE_ORIGIN: origin, MAPI_C3_FIXTURE_PROJECT: project };

test('owner fixture requires opt-in and exact synthetic owner scope', () => {
  assert.doesNotThrow(() => assertC3Scope(scoped, route));
  for (const env of [
    { ...scoped, MAPI_C3_FIXTURE_ENABLED: '0' },
    { ...scoped, MAPI_MAINTENANCE: '1' },
    { ...scoped, MAPI_C3_FIXTURE_PROJECT: 'proj_other' },
    { ...scoped, MAPI_C3_FIXTURE_ORIGIN: 'https://example.com' },
  ]) assert.throws(() => assertC3Scope(env, route));
  assert.throws(() => assertC3Scope(scoped, route, 'beta'));
  assert.throws(() => assertC3Scope(scoped, { ...route, origin: 'https://example.com' }));
});

test('failure proxy isolates one viewer and one list action and reports its version', async () => {
  const binding = { project, action: 'list', principalType: 'user', principal: user, route: { projectId: project, origin } };
  const request = value => new Request('https://keto-evaluator.internal/check', {
    method: 'POST', body: JSON.stringify({ binding: value }),
  });
  const env = {
    ...scoped, MAPI_C3_FAILURE_ENABLED: '1', MAPI_C3_OUTAGE_USER: user,
    CF_VERSION_METADATA: { id: 'proxy-version' },
    EVALUATOR: { fetch: async () => new Response(null, { status: 204 }) },
  };
  assert.equal((await c3Evaluate(request(binding), env)).status, 503);
  for (const value of [
    { ...binding, action: 'create' },
    { ...binding, principal: 'user_other' },
    { ...binding, project: 'proj_other', route: { projectId: 'proj_other', origin } },
    { ...binding, route: { projectId: project, origin: 'https://elsewhere.invalid' } },
  ]) assert.equal((await c3Evaluate(request(value), env)).status, 204);
  const ready = await c3Evaluate(new Request('https://keto-evaluator.internal/c3-ready'), env);
  assert.deepEqual(await ready.json(), { version: 'proxy-version' });
});

test('loopback relay reaches only fixed authenticated registry-scoped commands', async () => {
  const row = { state: 'active', origin, project_id: project, object_name: 'c3', generation: 1 };
  const env = {
    ...scoped, MAPI_C3_CONTROL_TOKEN: operatorToken, MAPI_C3_FIXTURE_TOKEN: ownerToken,
    PROJECT_REGISTRY: { getByName: () => ({ resolve: async () => row }) },
    NEXTGEN_APPLICATION: { getByName: () => ({
      c3SeedUsers: async (token, actual, lane) => {
        assert.equal(token, ownerToken);
        assert.deepEqual(actual, route);
        assert.equal(lane, 'alpha');
        return c3MemberIds;
      },
    }) },
  };
  const send = (body, token = operatorToken, host = '127.0.0.1') => relay.fetch(new Request(`http://${host}/c3-fixture`, {
    method: 'POST', headers: { authorization: `Bearer ${token}` }, body: JSON.stringify(body),
  }), { C3_CONTROL: { fetch: request => control.fetch(request, env) } });
  const valid = await send({ action: 'seed-alpha' });
  assert.equal(valid.status, 200);
  assert.deepEqual(await valid.json(), { members: c3MemberIds });
  assert.equal((await send({ action: 'seed-beta' })).status, 404);
  assert.equal((await send({ action: 'seed-alpha', sql: 'anything' })).status, 400);
  assert.equal((await send({ action: 'seed-alpha' }, 'wrong')).status, 404);
  assert.equal((await send({ action: 'seed-alpha' }, operatorToken, 'example.com')).status, 404);
  row.project_id = 'proj_other';
  assert.equal((await send({ action: 'seed-alpha' })).status, 404);
});

test('Empty readiness reaches only the configured Empty owner', async () => {
  const emptyOrigin = `https://b-${'2'.repeat(32)}.keto-admin.invalid`;
  const emptyRoute = { origin: emptyOrigin, projectId: 'proj_c3_empty', objectName: 'empty', generation: 1 };
  const row = { state: 'active', origin: emptyOrigin, project_id: emptyRoute.projectId, object_name: 'empty', generation: 1 };
  const state = { ownerVersion: 'empty-owner', proxyVersion: 'proxy', schemaVersion: 2, generation: 1 };
  const env = {
    ...scoped, MAPI_C3_CONTROL_TOKEN: operatorToken, MAPI_C3_FIXTURE_TOKEN: ownerToken,
    MAPI_C3_EMPTY_ORIGIN: emptyOrigin, MAPI_C3_EMPTY_PROJECT: emptyRoute.projectId,
    CF_VERSION_METADATA: { id: 'control' },
    PROJECT_REGISTRY: { getByName: () => ({ resolve: async actual => {
      assert.equal(actual, emptyOrigin);
      return row;
    } }) },
    NEXTGEN_APPLICATION: { getByName: name => {
      assert.equal(name, emptyRoute.objectName);
      return { c3State: async (token, actual, lane) => {
        assert.equal(token, ownerToken);
        assert.deepEqual(actual, emptyRoute);
        assert.equal(lane, 'empty');
        return state;
      } };
    } },
  };
  const send = (action, token = operatorToken) => control.fetch(new Request('https://c3-control.invalid/fixture', {
    method: 'POST', headers: { authorization: `Bearer ${token}` }, body: JSON.stringify({ action }),
  }), env);
  const response = await send('state-empty');
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ...state, controlVersion: 'control' });
  assert.equal((await send('state-empty', 'wrong')).status, 404);
  assert.equal((await send('seed-empty')).status, 400);
  row.project_id = project;
  assert.equal((await send('state-empty')).status, 404);
});

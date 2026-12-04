import assert from 'node:assert/strict';
import { test } from 'node:test';
import { changeFixtureKey } from './control.mjs';

const keyId = '3f9e1053-8054-47f2-bb00-8201d0a03ebb';
const requestId = '2454c9bd-0e86-4c85-9366-80ad7fbaee88';
const projects = [
  { projectId: 'proj_synthetic_a', tenantId: 'tenant-a', principalId: 'synthetic-machine-a' },
  { projectId: 'proj_synthetic_b', tenantId: 'tenant-b', principalId: 'synthetic-machine-b' },
];

function fixture(result) {
  const calls = [];
  const capture = operation => (request, principal) => {
    calls.push({ operation, request, principal });
    return result;
  };
  return {
    calls,
    env: {
      TALOS_MACHINE_FIXTURES: JSON.stringify(projects),
      PROJECTS: { getByName: project => {
        calls.push(project);
        return {
          handleAuthorizedIssue: capture('issue'),
          handleAuthorizedRotation: capture('rotate'),
          handleAuthorizedRevoke: capture('revoke'),
        };
      } },
    },
  };
}

test('mints in the configured synthetic scope and returns only one-time fields', async () => {
  const result = { status: 201, body: btoa(JSON.stringify({ issued_api_key: { key_id: keyId }, secret: 'issued-once', hidden: 'omitted' })) };
  const { env, calls } = fixture(result);
  assert.deepEqual(await changeFixtureKey(env, 'issue', { fixture: 0, kind: 'ungranted', requestId, project: projects[1].projectId }), {
    status: 201, keyId, secret: 'issued-once',
  });
  const [name, { operation, request, principal }] = calls;
  assert.equal(name, projects[0].projectId);
  assert.equal(operation, 'issue');
  assert.equal(request.project, name);
  assert.equal(principal, 'synthetic-machine-staging-operator');
  assert.deepEqual(JSON.parse(atob(request.body)), {
    name: 'machine-staging', actor_id: 'synthetic-machine-a-ungranted', scopes: ['project:read'], request_id: requestId, ttl: '7200s',
  });
  delete result.body;
  result.body = btoa(JSON.stringify({ issued_api_key: { key_id: keyId } }));
  assert.deepEqual(await changeFixtureKey(env, 'issue', { fixture: 1, kind: 'wrong-scope', requestId }), { status: 201, keyId });
  assert.equal(calls[2], projects[1].projectId);
  assert.deepEqual(JSON.parse(atob(calls[3].request.body)).scopes, ['fixture:unrelated']);
  result.body = btoa(JSON.stringify({ issued_api_key: { key_id: keyId }, secret: '' }));
  assert.deepEqual(await changeFixtureKey(env, 'issue', { fixture: 1, kind: 'wrong-scope', requestId }), { status: 201, keyId });
  assert.deepEqual(await changeFixtureKey(env, 'rotate', { fixture: 1, keyId }), { status: 503 });
});

test('rejects malformed or ambiguous control input before any Durable Object call', async () => {
  const { env, calls } = fixture(null);
  assert.deepEqual(await changeFixtureKey(env, 'issue', { fixture: 2, kind: 'allowed', requestId }), { status: 400 });
  assert.deepEqual(await changeFixtureKey(env, 'revoke', { fixture: 0, keyId: 'missing' }), { status: 400 });
  for (const scope of [undefined, 'broken-json', JSON.stringify([projects[0], projects[0]])]) {
    env.TALOS_MACHINE_FIXTURES = scope;
    assert.deepEqual(await changeFixtureKey(env, 'issue', { fixture: 0, kind: 'allowed', requestId }), { status: 503 });
  }
  assert.deepEqual(calls, []);
});

test('keeps terminal revoke statuses and omits upstream error details', async () => {
  const result = { status: 204, body: 'ignored' };
  const { env, calls } = fixture(result);
  assert.deepEqual(await changeFixtureKey(env, 'revoke', { fixture: 1, keyId }), { status: 204 });
  assert.equal(calls[0], projects[1].projectId);
  assert.equal(calls[1].request.url, `/v2alpha1/admin/issuedApiKeys/${keyId}:revoke`);
  result.status = 409;
  assert.deepEqual(await changeFixtureKey(env, 'revoke', { fixture: 1, keyId }), { status: 409 });
  env.PROJECTS.getByName = () => { throw Error('sensitive binding failure'); };
  assert.deepEqual(await changeFixtureKey(env, 'revoke', { fixture: 1, keyId }), { status: 503 });
});

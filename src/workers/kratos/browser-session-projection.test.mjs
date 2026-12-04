import assert from 'node:assert/strict';
import {test} from 'node:test';
import {browserSessionProof} from './browser-session-projection.mjs';

const scope = {
  projectId:'project', orgId:'org', database:'db', origin:'https://example.invalid',
  objectName:'owner', generation:1, schemaId:'default', schemaVersion:1,
};
const binding = {cookie:'synthetic-cookie', sessionId:'session', identityId:'identity'};
const digest = 'a'.repeat(64);
const pinned = {
  KRATOS_SESSION_READ_PROFILE:'kratos-v26.2.0-password-aal1-v1',
  KRATOS_SESSION_SCOPE:scope,
};
const proof = (cookieResult, readerResult = {status:'unavailable'}) => browserSessionProof({
  ...pinned,
  KRATOS_COOKIE_DIGEST:{async verify() { return cookieResult; }},
  KRATOS_LIVE_SESSION_READER:{async read() { return readerResult; }},
});

test('the browser projection requires the explicit reviewed profile and exact full scope', async () => {
  assert.equal(browserSessionProof({}), undefined);
  assert.equal(browserSessionProof({KRATOS_SESSION_READ_PROFILE:'off'}), undefined);
  assert.deepEqual(await browserSessionProof({...pinned, KRATOS_SESSION_READ_PROFILE:'unknown'})(scope, binding), {status:'unavailable'});
  assert.deepEqual(await browserSessionProof({...pinned, KRATOS_SESSION_SCOPE:{...scope, extra:true}})(scope, binding), {status:'unavailable'});
  for (const [name, value] of Object.entries(scope)) {
    const other = {...scope, [name]:typeof value === 'number' ? value + 1 : value + '2'};
    assert.deepEqual(await proof({status:'invalid'})(other, binding), {status:'unavailable'}, name);
  }
});

test('only the scoped, stored cookie is verified and only the digest reaches PostgreSQL', async () => {
  const active = {status:'active', expiresAtMs:Date.parse('2099-01-01T00:00:00Z')};
  const verify = browserSessionProof({
    ...pinned,
    KRATOS_COOKIE_DIGEST:{async verify(actualScope, cookie) {
      assert.deepEqual(actualScope, scope);
      assert.equal(cookie, binding.cookie);
      return {status:'verified', digest};
    }},
    KRATOS_LIVE_SESSION_READER:{async read(actualScope, request) {
      assert.deepEqual(actualScope, scope);
      assert.deepEqual(request, {sessionId:binding.sessionId, identityId:binding.identityId, digest});
      return active;
    }},
  });
  assert.deepEqual(await verify(scope, binding), active);
});

test('the highest-available browser profile selects only its own private reader method', async () => {
  const active = {status:'active', expiresAtMs:Date.parse('2099-01-01T00:00:00Z')};
  const env = {
    ...pinned,
    KRATOS_SESSION_READ_PROFILE:'kratos-v26.2.0-password-highest-available-v1',
    KRATOS_COOKIE_DIGEST:{async verify() { return {status:'verified', digest}; }},
  };
  const aal1 = {async read() { return active; }};
  const highest = {async readHighestAvailable(actualScope, tuple) {
    assert.deepEqual(actualScope, scope);
    assert.deepEqual(tuple, {sessionId:binding.sessionId, identityId:binding.identityId, digest});
    return active;
  }};
  assert.deepEqual(await browserSessionProof({...env, KRATOS_LIVE_SESSION_READER:aal1})(scope, binding), {status:'unavailable'});
  assert.deepEqual(await browserSessionProof({...env, KRATOS_LIVE_SESSION_READER:highest})(scope, binding), active);
});

test('only explicit incompatibility falls back and unexpected proofs fail closed', async () => {
  const verified = {status:'verified', digest};
  assert.deepEqual(await proof({status:'invalid'})(scope, binding), {status:'fallback'});
  for (const status of ['fallback', 'unauthenticated', 'unavailable']) {
    assert.deepEqual(await proof(verified, {status})(scope, binding), {status});
  }
  assert.deepEqual(await proof(verified, {status:'active', expiresAtMs:1})(scope, binding), {status:'unauthenticated'});
  for (const malformed of [null, {status:'verified'}, {...verified, digest:digest.toUpperCase()}, {...verified, invalid:true}]) {
    assert.deepEqual(await proof(malformed)(scope, binding), {status:'unavailable'});
  }
  for (const malformed of [null, {status:'active'}, {status:'active', expiresAtMs:Infinity}, {status:'unauthenticated', digest}]) {
    assert.deepEqual(await proof(verified, malformed)(scope, binding), {status:'unavailable'});
  }
  assert.deepEqual(await browserSessionProof(pinned)(scope, binding), {status:'unavailable'});
});

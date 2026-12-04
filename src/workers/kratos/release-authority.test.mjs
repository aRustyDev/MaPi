import assert from 'node:assert/strict';
import { checkReleaseAuthority } from './release-authority.mjs';

const scope = { projectId: 'project-a', orgId: 'org-a', origin: 'https://a.example.invalid', generation: 1 };
const binding = { scope, handle: 'a'.repeat(64), sessionId: 'session-a', identityId: 'identity-a' };
const active = { status: 'active', session: { id: 'session-a', active: true, identity: { id: 'identity-a', state: 'active' }, expires_at: new Date(Date.now() + 60_000).toISOString() } };
const service = result => ({ async authenticate(s, h) { assert.deepEqual(s, scope); assert.equal(h, binding.handle); return result; } });
assert.deepEqual(await checkReleaseAuthority(service(active), binding), { status: 'active' });
assert.deepEqual(await checkReleaseAuthority(service({ status: 'unauthenticated' }), binding), { status: 'inactive' });
assert.deepEqual(await checkReleaseAuthority(service({ status: 'unavailable' }), binding), { status: 'unavailable' });
assert.deepEqual(await checkReleaseAuthority(service({ status: 'other' }), binding), { status: 'unavailable' });
assert.deepEqual(await checkReleaseAuthority(service({ status: 'active', session: {} }), binding), { status: 'unavailable' });
assert.deepEqual(await checkReleaseAuthority(service({ ...active, session: { ...active.session, id: 'foreign' } }), binding), { status: 'inactive' });
assert.deepEqual(await checkReleaseAuthority(service({ ...active, session: { ...active.session, identity: { id: 'foreign', state: 'active' } } }), binding), { status: 'inactive' });
assert.deepEqual(await checkReleaseAuthority(service({ ...active, session: { ...active.session, expires_at: '2000-01-01T00:00:00Z' } }), binding), { status: 'inactive' });
for (const state of [undefined, null, 'unknown']) {
  assert.deepEqual(await checkReleaseAuthority(service({ ...active, session: { ...active.session, identity: { id: 'identity-a', state } } }), binding), { status: 'unavailable' });
}
assert.deepEqual(await checkReleaseAuthority(service({ ...active, session: { ...active.session, identity: { id: 'identity-a', state: 'inactive' } } }), binding), { status: 'inactive' });
for (const expires_at of ['9999', 'Thu, 01 Jan 2099 00:00:00 GMT', '2099-02-30T00:00:00Z', '2100-02-29T00:00:00Z', '2099-01-01T00:00:00+24:00', '2099-01-01T00:00:00']) {
  assert.deepEqual(await checkReleaseAuthority(service({ ...active, session: { ...active.session, expires_at } }), binding), { status: 'unavailable' }, expires_at);
}
for (const expires_at of ['2096-02-29T00:00:00Z', '2099-01-01T00:00:00.123456+01:30']) {
  assert.deepEqual(await checkReleaseAuthority(service({ ...active, session: { ...active.session, expires_at } }), binding), { status: 'active' }, expires_at);
}
assert.deepEqual(await checkReleaseAuthority({ async authenticate() { throw Error('synthetic outage'); } }, binding), { status: 'unavailable' });
assert.deepEqual(await checkReleaseAuthority(service(active), { ...binding, scope: { ...scope, generation: 0 } }), { status: 'unavailable' });
assert.deepEqual(await checkReleaseAuthority(service(active), { ...binding, handle: 'invalid' }), { status: 'unavailable' });
console.log('Private Kratos release authority contract passed (synthetic service).');

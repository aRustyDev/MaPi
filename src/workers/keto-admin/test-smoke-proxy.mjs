import assert from 'node:assert/strict';
import proxy from './smoke-proxy.js';

const run = '0123456789abcdef0123456789abcdef';
let calls = 0;
const env = {
  CONTROL: {
    async fetch(request, init) {
      assert.equal(request.url, 'https://control.invalid/');
      assert.equal(request.headers.get('authorization'), 'Bearer synthetic-operator');
      assert.equal(init.redirect, 'manual');
      return new Response(null, { status: 204 });
    },
  },
  ADMIN: {
    async fetch(request, init) {
      assert.equal(request.url, `https://b-${run}.keto-admin.invalid/api/v1/grants?project_id=proj_fixture`);
      assert.equal(request.method, 'POST');
      assert.equal(request.headers.get('host'), null);
      assert.equal(request.headers.get('origin'), `https://b-${run}.keto-admin.invalid`);
      assert.equal(request.headers.get('cookie'), 'session=synthetic');
      assert.equal(request.headers.get('x-zitadel-csrf'), 'synthetic-csrf');
      assert.equal(request.headers.get('idempotency-key'), 'synthetic-operation');
      assert.deepEqual(await request.json(), { relation: 'admin' });
      assert.equal(init.redirect, 'manual');
      assert.ok(init.signal instanceof AbortSignal);
      calls++;
      return new Response(null, { status: 303, headers: { location: '/login' } });
    },
  },
};

assert.equal((await proxy.fetch(new Request('http://127.0.0.1/ready'), env)).status, 204);
assert.equal((await proxy.fetch(new Request('http://127.0.0.1/other/grants'), env)).status, 404);
const result = await proxy.fetch(new Request(`http://127.0.0.1/${run}/b/api/v1/grants?project_id=proj_fixture`, {
  method: 'POST',
  headers: {
    host: 'foreign.invalid',
    origin: `https://b-${run}.keto-admin.invalid`,
    cookie: 'session=synthetic',
    'x-zitadel-csrf': 'synthetic-csrf',
    'idempotency-key': 'synthetic-operation',
  },
  body: JSON.stringify({ relation: 'admin' }),
}), env);
assert.equal(result.status, 303);
assert.equal(result.headers.get('location'), '/login');
assert.equal(calls, 1);
assert.equal((await proxy.fetch(new Request('http://127.0.0.1/control', {
  method: 'POST',
  headers: { authorization: 'Bearer synthetic-operator' },
}), env)).status, 204);

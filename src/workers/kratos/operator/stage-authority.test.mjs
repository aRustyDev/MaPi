import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

const primary = { projectId: 'project-a', orgId: 'org-a', database: 'db-a', origin: 'https://a.example.invalid', objectName: 'a', generation: 1, schemaId: 'default', schemaVersion: 1 };
const secondary = { ...primary, projectId: 'project-b', orgId: 'org-b', database: 'db-b', origin: 'https://b.example.invalid', objectName: 'b' };
const tokenA = 'a'.repeat(43);
const tokenB = 'b'.repeat(43);
const digest = token => createHash('sha256').update(token).digest('hex');

test('separate named authorities bind a presented credential to one exact scope and two operations', async () => {
  const parts = [
    ['./stage-authority.mjs', 'operator/stage-authority.mjs'], ['./routes.mjs', 'operator/routes.mjs'],
    ['./scope.mjs', 'operator/scope.mjs'], ['../prototype-scope.mjs', 'prototype-scope.mjs'],
  ];
  const modules = await Promise.all(parts.map(async ([file, path]) => ({
    type: 'ESModule', path, contents: await readFile(new URL(file, import.meta.url), 'utf8'),
  })));
  const common = { compatibilityDate: '2026-11-25', compatibilityFlags: ['nodejs_compat'] };
  const caller = `export default { async fetch(request, env) {
    if (request.method === 'GET') return env.PRIVATE.fetch(request);
    const { lane, credential, scope, action } = await request.json();
    return Response.json(await (lane === 'secondary' ? env.B : env.A).authorize(credential, scope, action));
  } };`;
  const runtime = new Miniflare(convertV4MiniflareOptions({ host: '127.0.0.1', port: 0, telemetry: { enabled: false }, workers: [
    { ...common, name: 'caller', modules: [{ type: 'ESModule', path: 'caller.mjs', contents: caller }], serviceBindings: {
      A: {name: 'auth-primary', entrypoint: 'StageOperatorAuth'},
      B: {name: 'auth-secondary', entrypoint: 'StageOperatorAuth'},
      PRIVATE: 'auth-primary',
    } },
    { ...common, name: 'auth-primary', modules, bindings: {OPERATOR_SCOPE: primary, OPERATOR_KEY_SHA256: digest(tokenA)} },
    { ...common, name: 'auth-secondary', modules, bindings: {OPERATOR_SCOPE: secondary, OPERATOR_KEY_SHA256: digest(tokenB)} },
  ] }));
  try {
    const call = async (fields = {}) => {
      const response = await runtime.dispatchFetch('http://127.0.0.1/', {
        method: 'POST', body: JSON.stringify({ credential: tokenA, scope: primary, action: 'list', ...fields }),
      });
      assert.equal(response.status, 200);
      return response.json();
    };
    assert.equal(await call(), true);
    assert.equal(await call({ action: 'detail' }), true);
    assert.equal(await call({ action: 'delete' }), false);
    assert.equal(await call({ lane:'secondary', credential:tokenB, scope:secondary }), true);
    assert.equal(await call({ lane:'secondary', scope:secondary }), false);
    assert.equal(await call({ credential:tokenB }), false);
    assert.equal(await call({ scope:secondary }), false);
    assert.equal(await call({ credential:'Bearer '+tokenA }), false);
    for (const change of [{ orgId:'org-b' }, { generation:2 }, { schemaVersion:2 }, { schemaId:'other' }, { origin:'http://a.example.invalid' }]) {
      assert.equal(await call({ scope:{...primary,...change} }), false);
    }
    assert.equal((await runtime.dispatchFetch('http://127.0.0.1/')).status,404);
  } finally { await runtime.dispose(); }
});

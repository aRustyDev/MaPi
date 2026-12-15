// Inspect and execute the two generated Wrangler dry-run packages unchanged.
// Only the operator credential and loopback control origin are synthetic.
import assert from 'node:assert/strict';
import { createHash, randomUUID } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

const [ownerDir, evaluatorDir] = process.argv.slice(2);
assert.ok(ownerDir && evaluatorDir && process.argv.length === 4, 'Supply owner and evaluator dry-run directories');
const config = async path => JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
const owner = await config('wrangler.split-staging.jsonc');
const evaluator = await config('../../experiments/keto-sqlite-do/owner-snapshot/wrangler.evaluator-staging.jsonc');
for (const entry of [owner, evaluator]) {
  assert.equal(entry.workers_dev, false);
  assert.equal(entry.preview_urls, false);
  assert.deepEqual(Object.keys(entry).sort(), [
    'name', 'compatibility_date', 'main', 'workers_dev', 'preview_urls',
    ...(entry === owner ? ['tail_consumers', 'vars', 'services', 'durable_objects', 'migrations'] : []),
  ].sort());
}
assert.deepEqual(owner.tail_consumers, []);
assert.deepEqual(owner.services, [{ binding: 'MAPI_KETO_EVALUATOR', service: evaluator.name }]);
assert.deepEqual(owner.durable_objects.bindings, [
  { name: 'NEXTGEN_APPLICATION', class_name: 'NextgenApplication' },
  { name: 'PROJECT_REGISTRY', class_name: 'ProjectRegistry' },
]);
assert.deepEqual(owner.vars, {
  MAPI_APP_ORIGIN: 'https://a.keto-admin.invalid', MAPI_SCHEMA_TARGET: '2',
  MAPI_MANAGEMENT_ENABLED: '1', MAPI_ADMIN_INTAKE_ENABLED: '1', MAPI_ADMIN_OWNER_ENABLED: '1',
});
async function modules(dir, entry) {
  const files = (await readdir(dir)).filter(name => !['README.md', entry + '.map'].includes(name));
  const wasm = files.find(name => name.endsWith('.wasm'));
  assert.ok(wasm);
  assert.deepEqual(files.sort(), [entry, wasm].sort());
  const code = await readFile(join(dir, entry), 'utf8');
  const binary = await readFile(join(dir, wasm));
  assert.ok(code.includes('./' + wasm));
  assert.doesNotMatch(code, /setSnapshotFailure|MAPI_TEST_EVALUATOR_FAILURE|admin-cursor-test-worker/);
  for (const [path, body] of [[entry, code], [wasm, binary]]) {
    console.log(path, createHash('sha256').update(body).digest('hex'));
  }
  return [{ type: 'ESModule', path: entry, contents: code }, { type: 'CompiledWasm', path: wasm, contents: binary }];
}
const ownerModules = await modules(ownerDir, 'phase1-owner.js');
const evaluatorModules = await modules(evaluatorDir, 'evaluator-worker.js');
const paths = { 'fail-audit': 'POST', counts: 'GET', evict: 'POST', recovery: 'POST' };
const embedded = new Set(Array.from(ownerModules[0].contents.matchAll(/\/_mapi\/admin\/test\/([a-z-]+)/g), m => m[1]));
assert.deepEqual(embedded, new Set(Object.keys(paths)));
for (const origin of [owner.vars.MAPI_APP_ORIGIN, 'http://127.0.0.1']) {
  const token = randomUUID();
  const outboundService = () => { throw Error('unexpected egress'); };
  const mf = new Miniflare(convertV4MiniflareOptions({
    host: '127.0.0.1', port: 0, telemetry: { enabled: false }, workers: [{
      name: owner.name, compatibilityDate: owner.compatibility_date, modules: ownerModules, outboundService,
      bindings: { ...owner.vars, MAPI_APP_ORIGIN: origin, MAPI_OPERATOR_TOKEN: token },
      durableObjects: Object.fromEntries(owner.durable_objects.bindings.map(binding =>
        [binding.name, { className: binding.class_name, useSQLite: true }])),
      serviceBindings: { MAPI_KETO_EVALUATOR: evaluator.name },
    }, {
      name: evaluator.name, compatibilityDate: evaluator.compatibility_date, modules: evaluatorModules, outboundService,
    }, {
      // Invoke RPC within workerd. The Node proxy cannot reliably transfer
      // synchronous remote exceptions. No test binding is added to the owner.
      name: 'local-probe', compatibilityDate: owner.compatibility_date, outboundService,
      durableObjects: { TARGET: { className: 'NextgenApplication', scriptName: owner.name, useSQLite: true } },
      modules: true,
      script: `export default { async fetch(request, env) {
        const methods = ['failNextAudit', 'testCounts', 'evict', 'testRecovery', 'adminSessionIdentity', 'advanceRecoveryInvalidation'];
        const outcomes = [];
        for (const method of methods) {
          const stub = env.TARGET.getByName('application');
          try { await stub[method](); outcomes.push('allowed'); }
          catch (error) { outcomes.push(error.message); }
        }
        return Response.json(outcomes);
      }};`,
    }],
  }));
  try {
    const check = async (path, method, authorized, expected) => {
      const headers = authorized ? { Authorization: 'Bearer ' + token } : {};
      const res = await mf.dispatchFetch(origin + '/_mapi/admin/' + path, { method, headers, redirect: 'manual' });
      await res.arrayBuffer();
      assert.equal(res.status, expected, path + ' expected ' + expected + ', got ' + res.status);
    };
    await check('status', 'GET', true, 200);
    await check('status', 'GET', false, 404);
    const service = await mf.getWorker(evaluator.name);
    const control = await service.fetch('https://evaluator.invalid/check');
    assert.equal(control.status, 405);
    await control.arrayBuffer();
    for (const [route, method] of Object.entries(paths)) {
      await check('test/' + route, method, false, 404);
      await check('test/' + route, method, true, 405);
      const res = await service.fetch('https://evaluator.invalid/_mapi/admin/test/' + route, { method });
      assert.equal(res.status, 404);
      await res.arrayBuffer();
    }
    const probe = await mf.getWorker('local-probe');
    const rpc = await probe.fetch('https://probe.invalid/');
    assert.equal(rpc.status, 200);
    assert.deepEqual(await rpc.json(), [
      ...Array(4).fill('Local testing is disabled'),
      'Identity bridge disabled', 'Recovery invalidation is not enabled',
    ]);
    await check('status', 'GET', true, 200);
    console.log('PASS four routes, six private RPC guards, evaluator denials and positive controls', new URL(origin).hostname);
  } finally {
    await mf.dispose();
  }
}

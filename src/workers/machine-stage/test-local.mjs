import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { parseTenantMap, resolveTenant } from './tenant-map.js';
import proxy from './loopback.js';

const rows = [{ projectId: 'proj_a', tenantId: 'tenant-a' }, { projectId: 'proj_b', tenantId: 'tenant-b' }];
test('only an exact two-project trusted map resolves', () => {
  const raw = JSON.stringify(rows);
  assert.deepEqual(resolveTenant(raw, 'proj_a'), rows[0]);
  assert.deepEqual(resolveTenant(raw, 'proj_b'), rows[1]);
  assert.equal(resolveTenant(raw, 'proj_other'), null);
  for (const value of [undefined, '', '{}', '[]', JSON.stringify([rows[0]]), JSON.stringify([rows[0], rows[0]]), JSON.stringify([...rows, rows[0]]), JSON.stringify([{ ...rows[0], extra: 'x' }, rows[1]])]) assert.equal(parseTenantMap(value), null);
});
test('loopback caller forwards only fixed synthetic operations and origins', async () => {
  const requests = [];
  const env = { APP: { async fetch(request, options) { requests.push([request, options]); return new Response(null, { status: 204 }); } } };
  assert.equal((await proxy.fetch(new Request('http://localhost/ready'), env)).status, 204);
  for (const path of ['/a/_mapi/admin/restore', '/a/_mapi/machine/project/status?project=other', '/c/_mapi/admin/status', '/b/_mapi/admin/init']) {
    assert.equal((await proxy.fetch(new Request('http://localhost' + path), env)).status, 404);
  }
  const bad = new Request('http://localhost/a/_mapi/admin/projects', { method: 'POST', body: JSON.stringify({ origin: 'https://other.invalid' }) });
  assert.equal((await proxy.fetch(bad, env)).status, 403);
  assert.equal(requests.length, 0);
  const create = new Request('http://localhost/a/_mapi/admin/projects', { method: 'POST', headers: { authorization: 'Bearer synthetic' }, body: JSON.stringify({ name: 'fixture', origin: 'https://b.machine-stage.invalid' }) });
  assert.equal((await proxy.fetch(create, env)).status, 204);
  assert.equal(requests[0][0].url, 'https://a.machine-stage.invalid/_mapi/admin/projects');
  assert.equal(requests[0][1].redirect, 'manual');
  assert.equal((await proxy.fetch(new Request('http://localhost/b/_mapi/machine/project/status'), env)).status, 204);
  assert.equal(requests[1][0].url, 'https://b.machine-stage.invalid/_mapi/machine/project/status');
});
test('deployable staging configurations have private dedicated bindings', async () => {
  const app = JSON.parse(await readFile(new URL('./wrangler.app.jsonc', import.meta.url)));
  const tenant = JSON.parse(await readFile(new URL('./wrangler.tenant.jsonc', import.meta.url)));
  for (const config of [app, tenant]) { assert.equal(config.workers_dev, false); assert.equal(config.preview_urls, false); assert.equal(config.routes, undefined); assert.equal(config.route, undefined); }
  assert.equal(app.main, '../../../worker/app.js'); assert.equal(app.vars.MAPI_MACHINE_ENABLED, '1');
  assert.deepEqual(app.services.map(({ binding, service, entrypoint }) => [binding, service, entrypoint]), [
    ['TALOS_MACHINE', 'mapi-talos-staging', 'TalosMachine'],
    ['MAPI_MACHINE_PERMISSION', 'mapi-keto-machine-private-staging', 'MachinePermission'],
    ['MAPI_MACHINE_TENANTS', 'mapi-machine-tenant-private-staging', undefined],
  ]);
  assert.deepEqual(app.durable_objects.bindings.map(x => x.name), ['NEXTGEN_APPLICATION', 'PROJECT_REGISTRY']);
  assert.ok(app.durable_objects.bindings.every(x => !x.script_name));
});

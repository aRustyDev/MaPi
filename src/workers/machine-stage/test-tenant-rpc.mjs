import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';

const map = JSON.stringify([{ projectId: 'proj_a', tenantId: 'tenant-a' }, { projectId: 'proj_b', tenantId: 'tenant-b' }]);
const worker = await readFile('src/workers/machine-stage/tenant-worker.js', 'utf8');
const helper = await readFile('src/workers/machine-stage/tenant-map.js', 'utf8');
const caller = `export default { async fetch(request,env) { const id = new URL(request.url).pathname.slice(1); return Response.json(await env.TENANT.resolve(id)); } };`;
let mf;
try {
  mf = new Miniflare(convertV4MiniflareOptions({ host: '127.0.0.1', port: 0, telemetry: { enabled: false }, workers: [
    { name: 'tenant-caller', compatibilityDate: '2026-11-18', modules: [{ type: 'ESModule', path: 'caller.js', contents: caller }], serviceBindings: { TENANT: 'tenant-service' } },
    { name: 'tenant-service', compatibilityDate: '2026-11-18', bindings: { MAPI_MACHINE_TENANT_MAP: map }, modules: [{ type: 'ESModule', path: 'tenant-worker.js', contents: worker }, { type: 'ESModule', path: 'tenant-map.js', contents: helper }] },
  ] }));
  assert.deepEqual(await (await mf.dispatchFetch('http://localhost/proj_a')).json(), { projectId: 'proj_a', tenantId: 'tenant-a' });
  assert.equal(await (await mf.dispatchFetch('http://localhost/proj_other')).json(), null);
  console.log('Private tenant RPC resolves only configured synthetic projects.');
} finally { if (mf) await mf.dispose(); }

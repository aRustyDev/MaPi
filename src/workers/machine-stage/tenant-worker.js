import { WorkerEntrypoint } from 'cloudflare:workers';
import { resolveTenant } from './tenant-map.js';

// Private RPC only. No public fetch handler or request-provided tenant selector.
export default class TenantResolver extends WorkerEntrypoint {
  fetch() { return new Response(null, { status: 404 }); }
  resolve(projectId) { return resolveTenant(this.env.MAPI_MACHINE_TENANT_MAP, projectId); }
}

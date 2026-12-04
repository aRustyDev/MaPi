import { createPermissionAdapter } from './permission-adapter.js';
import { isManagementRouteUnavailable, isValidManagementRoute } from './management-proxy.js';

const headers = { 'cache-control': 'no-store' };
const reply = (status) => new Response(null, { status, headers });

// Private opt-in composition only; no public entry mounts this.
export async function handleMachineIngress(request, env) {
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.pathname !== '/_mapi/machine/project/status' || url.search) return reply(404);
  const auth = request.headers.get('authorization');
  if (request.headers.has('cookie') || request.headers.has('x-api-key') || request.headers.has('proxy-authorization')) return reply(400);
  if (!auth) return reply(401);
  const match = /^Bearer ([^\s,]{1,4096})$/.exec(auth);
  if (!match) return reply(400);
  if (env.MAPI_MAINTENANCE === '1') return reply(503);
  try {
    const route = await env.PROJECT_REGISTRY.getByName('projects').resolve(url.origin);
    if (!isValidManagementRoute(route, url.origin)) return reply(404);
    if (isManagementRouteUnavailable(route)) return reply(503);
    if (route.state !== 'active') return reply(404);
    const tenant = await env.MAPI_MACHINE_TENANTS.resolve(route.project_id);
    if (!tenant || tenant.projectId !== route.project_id || typeof tenant.tenantId !== 'string' || !tenant.tenantId) return reply(503);
    const verified = await env.TALOS_MACHINE.verifyMachine({ project: route.project_id, credential: match[1] });
    if (verified?.decision === 'deny') return reply(401);
    if (verified?.decision !== 'allow' || verified.project !== route.project_id ||
        typeof verified.actorId !== 'string' || !verified.actorId || typeof verified.keyId !== 'string' || !verified.keyId ||
        !Array.isArray(verified.scopes) || !verified.scopes.every((scope) => typeof scope === 'string') ||
        typeof verified.generation !== 'string' || !verified.generation || verified.generation.length > 64) return reply(503);
    if (!verified.scopes.includes('project:read')) return reply(403);
    const check = createPermissionAdapter({ actions: ['project.read'], decide: (input) => env.MAPI_MACHINE_PERMISSION.decide(input) });
    const target = { tenantId: tenant.tenantId, projectId: route.project_id, action: 'project.read', resourceType: 'project', resourceId: route.project_id };
    const decision = await check({ tenantId: tenant.tenantId, projectId: route.project_id, principalId: verified.actorId }, target);
    if (decision === 'deny') return reply(403);
    if (decision !== 'allow') return reply(503);
    const owner = env.NEXTGEN_APPLICATION.getByName(route.object_name);
    const result = await owner.machineProjectStatus({ projectId: route.project_id, origin: route.origin, objectName: route.object_name, generation: route.generation }, { project: route.project_id, keyId: verified.keyId, generation: verified.generation });
    if (result?.decision === 'deny') return reply(401);
    if (result?.decision !== 'allow' || typeof result.ready !== 'boolean') return reply(503);
    return Response.json({ ready: result.ready }, { headers });
  } catch { return reply(503); }
}

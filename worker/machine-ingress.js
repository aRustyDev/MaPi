import { createPermissionAdapter } from './permission-adapter.js';
import { isManagementRouteUnavailable, isValidManagementRoute } from './management-proxy.js';

const headers = { 'cache-control': 'no-store' };
const reply = (status) => new Response(null, { status, headers });

// Only internal, bounded primitive records are passed here. The runtime console
// remains trusted: an in-process synchronous stall cannot be preempted.
function machineDiagnostic(method, fields) {
  try {
    const record = Object.assign(Object.create(null), fields);
    const result = console[method](JSON.stringify(record));
    if (result && (typeof result === 'object' || typeof result === 'function')) {
      Promise.resolve(result).then(undefined, () => {});
    }
  } catch { /* diagnostic loss */ }
}

// Private opt-in composition only; no public entry mounts this.
export async function handleMachineIngress(request, env, ctx) {
  let stage = 'credentials';
  const timing = env.MAPI_MACHINE_TIMING === '1' ? Object.create(null) : null;
  let started = timing ? Date.now() : 0;
  const elapsed = () => {
    if (!timing) return;
    const now = Date.now();
    timing[stage] = Math.min(3600000, Math.max(0, now - started));
    started = now;
  };
  const record = (outcome) => {
    try {
      ctx?.tracing?.getActiveSpan()?.setAttribute(`mapi.machine.${stage}`, outcome);
    } catch {
      // Tracing failures do not change an admission decision.
    }
  };
  const advance = (next) => {
    elapsed();
    record('pass');
    stage = next;
  };
  const finish = (response, reason) => {
    const outcome = response.status === 200 ? 'allow' : response.status === 503 ? 'unavailable' : 'deny';
    elapsed();
    record(outcome);
    if (timing) {
      machineDiagnostic('log', { event: 'mapi.machine.timing', outcome, ms: timing });
    }
    if (outcome === 'unavailable' && env.MAPI_MACHINE_DIAGNOSTICS === '1') {
      try {
        machineDiagnostic('warn', { event: 'mapi.machine.unavailable', stage, reason, timestamp: Date.now() });
      } catch {
        // Observability never governs admission.
      }
    }
    return response;
  };
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.pathname !== '/_mapi/machine/project/status' || url.search) return finish(reply(404));
  const auth = request.headers.get('authorization');
  if (request.headers.has('cookie') || request.headers.has('x-api-key') || request.headers.has('proxy-authorization')) return finish(reply(400));
  if (!auth) return finish(reply(401));
  const match = /^Bearer ([^\s,]{1,4096})$/.exec(auth);
  if (!match) return finish(reply(400));
  advance('maintenance');
  if (env.MAPI_MAINTENANCE === '1') return finish(reply(503), 'maintenance');
  try {
    advance('registry');
    const route = await env.PROJECT_REGISTRY.getByName('projects').resolveMachine(url.origin);
    if (!isValidManagementRoute(route, url.origin)) return finish(reply(404));
    if (isManagementRouteUnavailable(route)) return finish(reply(503), 'route_unavailable');
    if (route.state !== 'active') return finish(reply(404));
    advance('tenant');
    const tenant = await env.MAPI_MACHINE_TENANTS.resolve(route.project_id);
    if (!tenant || tenant.projectId !== route.project_id || typeof tenant.tenantId !== 'string' || !tenant.tenantId) return finish(reply(503), 'tenant_invalid');
    advance('verification');
    const verified = await env.TALOS_MACHINE.verifyMachine({ project: route.project_id, credential: match[1] });
    if (verified?.decision === 'deny') return finish(reply(401));
    if (verified?.decision !== 'allow' || verified.project !== route.project_id ||
        typeof verified.actorId !== 'string' || !verified.actorId || typeof verified.keyId !== 'string' || !verified.keyId ||
        !Array.isArray(verified.scopes) || !verified.scopes.every((scope) => typeof scope === 'string') ||
        typeof verified.generation !== 'string' || !verified.generation || verified.generation.length > 64) return finish(reply(503), 'verification_unavailable');
    advance('scope');
    if (!verified.scopes.includes('project:read')) return finish(reply(403));
    advance('permission');
    const check = createPermissionAdapter({
      actions: ['project.read'],
      decide: (input) => env.MAPI_MACHINE_PERMISSION.decide(input),
    });
    const target = { tenantId: tenant.tenantId, projectId: route.project_id, action: 'project.read', resourceType: 'project', resourceId: route.project_id };
    const checked = await check.withObservation({ tenantId: tenant.tenantId, projectId: route.project_id, principalId: verified.actorId }, target, { signal: request.signal });
    const decision = checked.decision;
    if (timing) {
      machineDiagnostic('log', { event: 'mapi.permission.decision', ...checked.observation });
    }
    if (decision === 'deny') return finish(reply(403));
    if (decision !== 'allow' || request.signal.aborted) return finish(reply(503), 'permission_unavailable');
    advance('owner_gate');
    const owner = env.NEXTGEN_APPLICATION.getByName(route.object_name);
    if (request.signal.aborted) return finish(reply(503), 'permission_unavailable');
    const result = await owner.machineProjectStatus({ projectId: route.project_id, origin: route.origin, objectName: route.object_name, generation: route.generation }, { project: route.project_id, keyId: verified.keyId, generation: verified.generation });
    if (request.signal.aborted) return finish(reply(503), 'owner_unavailable');
    if (result?.decision === 'deny') return finish(reply(401));
    if (result?.decision !== 'allow' || typeof result.ready !== 'boolean') return finish(reply(503), 'owner_unavailable');
    return finish(Response.json({ ready: result.ready }, { headers }));
  } catch { return finish(reply(503), 'exception'); }
}

import { logAdminUnavailable, logOverload } from './runtime-diagnostics.js';
import { handleManagementIngress, isAdminManagementRoute, isManagementRoute, isManagementRouteUnavailable, isValidManagementRoute } from './management-proxy.js';
const noStore = { 'cache-control': 'no-store' };

// Shared by the separate management build and its local end-to-end harness.
export async function handleManagementApp(request, env, fallback) {
  const url = new URL(request.url);
  const admin = isAdminManagementRoute(request.method, url.pathname);
  if (!admin && !isManagementRoute(request.method, url.pathname)) return fallback.fetch(request, env);
  if (admin && env.MAPI_ADMIN_INTAKE_ENABLED !== '1') return new Response(null, { status: 404, headers: noStore });
  if (env.MAPI_MANAGEMENT_ENABLED !== '1') return new Response(null, { status: 404, headers: noStore });
  const diagnostics = admin && env.MAPI_ADMIN_FAILURE_DIAGNOSTICS === '1';
  const unavailable = reason => {
    logAdminUnavailable(diagnostics, request.method, 'owner_ingress', reason);
    return new Response(null, { status: 503, headers: noStore });
  };
  if (env.MAPI_MAINTENANCE === '1') return unavailable('maintenance');
  try {
    const registry = env.PROJECT_REGISTRY.getByName('projects');
    const route = await registry.resolve(url.origin);
    if (!isValidManagementRoute(route, url.origin)) return new Response(null, { status: 404, headers: noStore });
    if (isManagementRouteUnavailable(route)) return unavailable('route_unavailable');
    if (route.state !== 'active') return new Response(null, { status: 404, headers: noStore });
    const object = env.NEXTGEN_APPLICATION.getByName(route.object_name);
    const status = await object.status(false, { projectId: route.project_id, origin: route.origin, objectName: route.object_name, generation: route.generation });
    if (!status.recoveryReady || status.fenceReady === false || status.maintenance === true ||
        (env.MAPI_REQUIRE_OWNER_MAINTENANCE_CHECK === '1' && status.maintenance !== false)) {
      return unavailable('owner_unready');
    }
    if (admin && status.adminAuthorityReady !== true) return unavailable('owner_unready');
    return handleManagementIngress(request, registry, env.NEXTGEN_APPLICATION, { admin, diagnostics });
  } catch (error) {
    logOverload(error, 'management');
    return unavailable('exception');
  }
}

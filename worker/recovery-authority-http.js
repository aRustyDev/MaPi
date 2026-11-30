import { handleBootstrapVerification, handleBootstrapSourceVerification } from './recovery-bootstrap-http.js';
import { handleRecoveryControl } from './recovery-control-http.js';
import { handleInventoryRequest } from './recovery-inventory-http.js';
import { handleCustodyRequest } from './recovery-custody-http.js';
import { handlePolicyRequest } from './recovery-policy-http.js';
import { handleBootstrapAdmin } from './recovery-bootstrap-admin-http.js';

// This entry point is only for isolated staging qualification. Each handler
// checks its own Access audience; the caller must be the directly invoked
// Worker, because Access context is not propagated by service bindings.
export async function handleRecoveryAuthorityRequest(request, env, ctx) {
  const headers = { 'cache-control': 'no-store' };
  if (env.MAPI_LOCAL_TEST !== '1' || env.MAPI_RECOVERY_AUTHORITY_HTTP_STAGING_ENABLED !== '1') return new Response(null, { status: 404, headers });
  const path = new URL(request.url).pathname;
  if (path === '/v1/inventory/bootstrap/verify') return handleBootstrapVerification(request, env, ctx);
  if (path.startsWith('/v1/inventory/authority/')) return handleBootstrapAdmin(request, env, ctx);
  if (path.startsWith('/v1/inventory/source/')) return handleBootstrapSourceVerification(request, env, ctx);
  if (path.startsWith('/v1/recovery/control/')) return handleRecoveryControl(request, env, ctx);
  if (path.startsWith('/v1/recovery/inventory/')) return handleInventoryRequest(request, env, ctx);
  if (path.startsWith('/v1/recovery/custody/')) return handleCustodyRequest(request, env, ctx);
  if (path.startsWith('/v1/recovery/policy/')) return handlePolicyRequest(request, env, ctx);
  return new Response(null, { status: 404, headers });
}

export default { fetch: handleRecoveryAuthorityRequest };

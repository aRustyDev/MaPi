import { handleRecoveryAuthorityRequest } from '../worker/recovery-authority-http.js';

const audience = 'test-audience';
export default {
  fetch(request, env, ctx) {
    if (new URL(request.url).pathname === '/ready') return new Response(null, { status: 204 });
    const passthrough = { getByName: () => ({
      verifyBootstrap: async challenge => challenge,
      register: async (_secret, evidence) => ({ registered: true, projectId: evidence.projectId }),
      verifyClientInventory: async challenge => challenge,
      verifyPreparation: async challenge => challenge,
      status: async (_secret, projectId) => ({ projectId }),
      verifyCustody: async challenge => challenge,
      authorizeStore: async challenge => challenge,
      registerOwner: async () => ({ ok: true }),
    }) };
    return handleRecoveryAuthorityRequest(request, {
      ...env,
      MAPI_BOOTSTRAP_ACCESS_AUD: audience, MAPI_CLIENT_SOURCE_ACCESS_AUD: audience,
      MAPI_BOOTSTRAP_REGISTER_ACCESS_AUD: audience, MAPI_BOOTSTRAP_AUTHORITY_CONTROL_TOKEN: 'synthetic-bootstrap',
      MAPI_PREPARATION_ACCESS_AUD: audience, MAPI_INVENTORY_STATUS_ACCESS_AUD: audience,
      MAPI_CUSTODY_VERIFYCUSTODY_ACCESS_AUD: audience, MAPI_POLICY_AUTHORIZESTORE_ACCESS_AUD: audience,
      MAPI_POLICY_REGISTEROWNER_ACCESS_AUD: 'another-audience',
      MAPI_INVENTORY_CONTROL_TOKEN: 'synthetic-inventory', MAPI_SECRET_CONTROL_TOKEN: 'synthetic-vault',
      MAPI_SECRET_POLICY_CONTROL_TOKEN: 'synthetic-policy',
      RECOVERY_BOOTSTRAP_AUTHORITY: passthrough, RECOVERY_BOOTSTRAP_SOURCE_AUTHORITY: passthrough,
      RECOVERY_PRECONDITION_AUTHORITY: passthrough, RECOVERY_CREDENTIAL_INVENTORY: passthrough,
      RECOVERY_CLIENT_SECRET_AUTHORITY: passthrough, RECOVERY_SECRET_POLICY_OBJECT: passthrough,
    }, ctx);
  },
};

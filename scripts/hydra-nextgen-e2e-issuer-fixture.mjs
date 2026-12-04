// Test-only access to the private issuer methods. No production route imports
// this Worker; in particular it does not expose mint methods in worker.js.
import { Issuer, HydraIssuer } from '../src/workers/hydra-issuer/worker.js';
export { HydraIssuer };

export class NextgenE2EIssuer extends Issuer {
  // Matches the existing hook-test fixture's synthetic public client, scoped
  // to the issuer selected by the real project registry for this test.
  async seed(issuer) {
    const result = await this.discovery(issuer, '/.well-known/openid-configuration');
    if (result.status !== 200) throw new Error('issuer initialization failed');
    const [network] = this.ctx.storage.sql.exec('SELECT id FROM networks').toArray();
    if (!network) throw new Error('network unavailable');
    this.ctx.storage.sql.exec(`INSERT INTO hydra_client
      (id,client_name,client_secret,redirect_uris,grant_types,response_types,scope,owner,policy_uri,tos_uri,client_uri,logo_uri,contacts,sector_identifier_uri,jwks,jwks_uri,request_uris,token_endpoint_auth_method,request_object_signing_alg,userinfo_signed_response_alg,subject_type,allowed_cors_origins,audience,nid)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      'fixture-client', 'Fixture', '', JSON.stringify(['https://relying-party.example/callback']),
      JSON.stringify(['authorization_code', 'refresh_token']), JSON.stringify(['code']), 'openid offline_access',
      '', '', '', '', '', '[]', '', '{}', '', '[]', 'none', '', '', 'public', '[]', '[]', network.id);
    return true;
  }
  // Deliberately inherit authorization(), token(), verifyAuthority() and close()
  // unchanged: the live authority binding belongs to the issuer itself.
  admin(issuer, request) { return this.invoke(issuer, request); }
}

export default {
  async fetch(request, env) {
    if (request.method !== 'POST') return new Response(null, { status: 404 });
    try {
      const { op, issuer, args = [] } = await request.json();
      if (typeof issuer !== 'string' || !['seed', 'admin', 'authorization', 'token'].includes(op)) return new Response(null, { status: 400 });
      const owner = env.ISSUER.getByName(issuer);
      const result = op === 'seed' ? await owner.seed(issuer) : await owner[op](issuer, ...args);
      return Response.json(result);
    } catch (error) {
      return Response.json({ fixtureError: String(error) }, { status: 500 });
    }
  },
};

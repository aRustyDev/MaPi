import { DurableObject, WorkerEntrypoint } from "cloudflare:workers";
import { SessionAuthority, SessionStore } from "./session-authority.mjs";
export { SessionStore };

export class FixtureMapping extends DurableObject {
  async put(value) { await this.ctx.storage.put("binding", value); }
  async get() { return this.ctx.storage.get("binding"); }
  async close(session, grant) {
    const mapping = await this.get();
    if (!mapping || mapping.session !== session || mapping.grant !== grant) return false;
    await this.ctx.storage.put("closed", { session, grant }); return true;
  }
  async closed() { return this.ctx.storage.get("closed") ?? null; }
}
function authority(env) {
  return new SessionAuthority(env.SESSIONS, (_scope, credential) => env.KRATOS.fetch("http://kratos.invalid/sessions/whoami", { headers: { "x-session-token": credential } }));
}
export class AuthorityService extends WorkerEntrypoint {
  authenticate(scope, handle) { return authority(this.env).authenticate(scope, handle); }
}
export class GrantService extends WorkerEntrypoint {
  mapping() { return this.env.MAPPING.getByName("fixture"); }
  async lookup(session, grant) {
    const mapping = await this.mapping().get();
    return mapping?.session === session && mapping?.grant === grant ? mapping : null;
  }
  closeGrant(session, grant) { return this.mapping().close(session, grant); }
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/fixture/setup") {
      const { credential, kratosSession, identityId, grant } = await request.json();
      const scope = { projectId: "synthetic-project", orgId: "synthetic-org", origin: "https://fixture.invalid", generation: 1 };
      const svc = authority(env);
      const handle = await svc.consume(scope, await svc.issue(scope, credential));
      await env.MAPPING.getByName("fixture").put({ provider: "kratos", session: "kratos_fixture", grant, binding: { scope, handle, sessionId: kratosSession, identityId } });
      const linked = await env.HYDRA.fixture({ action: "link", session: "kratos_fixture", grant });
      return Response.json({ linked });
    }
    if (url.pathname === "/fixture/legacy-auth") return env.LEGACY.fetch("http://localhost/oauth2/auth?response_type=token");
    if (url.pathname === "/fixture/closed") return Response.json(await env.MAPPING.getByName("fixture").closed());
    if (url.pathname === "/fixture/barrier") return Response.json(await env.HYDRA.fixture(await request.json()));
    return env.HYDRA.fetch(request);
  },
};

import { WorkerEntrypoint } from "cloudflare:workers";
import { SessionAuthority, SessionStore } from "./session-authority.mjs";
export { SessionStore };
export { RegistrationOwner } from "./registration-owner.mjs";
function authority(env) {
  return new SessionAuthority(env.SESSIONS, (_scope, credential) => env.KRATOS.fetch("http://kratos.invalid/sessions/whoami", { headers: { "x-session-token": credential } }));
}
async function pg(env, action, args) {
  const response = await env.PG_NODE.fetch("http://fixture.invalid/", { method: "POST", body: JSON.stringify({ action, args }) });
  if (!response.ok) throw new Error("private store unavailable");
  return response.json();
}
export class AuthorityService extends WorkerEntrypoint {
  authenticate(scope, handle) { return authority(this.env).authenticate(scope, handle); }
}
export class RegistrationDatabase extends WorkerEntrypoint {
  create(binding, code) { return pg(this.env, "create", [binding, code]); }
  lookup(binding) { return pg(this.env, "intent", [binding]); }
  cleanup(binding) { return pg(this.env, "cleanup", [binding]); }
}
export class GrantService extends WorkerEntrypoint {
  async lookup(session, grant) {
    const mapping = await pg(this.env, "resolve", [session, grant]);
    if (!mapping) return null;
    const state = await this.env.REGISTRATIONS.getByName(mapping.registration).state();
    return state?.state === "linked" && state.session === session && state.grant_id === grant ? mapping : null;
  }
  async closeGrant(session, grant) {
    const mapping = await this.lookup(session, grant);
    return mapping ? this.env.REGISTRATIONS.getByName(mapping.registration).close() : false;
  }
}
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/fixture/setup") {
      const { credential, code } = await request.json();
      const scope = { projectId: "synthetic-project", orgId: "synthetic-org", origin: "https://fixture.invalid", generation: 1 };
      const svc = authority(env);
      const handle = await svc.consume(scope, await svc.issue(scope, credential));
      const verified = await svc.authenticate(scope, handle);
      if (verified.status !== "active") throw Error("Kratos session unavailable");
      const registration = "registration_fixture", session = "kratos_fixture";
      const owner = env.REGISTRATIONS.getByName(registration);
      const intent = { provider: "kratos", registration, session };
      if (!await owner.reserve(intent) || !await owner.submit(intent, code)) throw Error("registration unavailable");
      const mapping = await pg(env, "bind", [registration, session, { scope, handle, sessionId: verified.session.id, identityId: verified.session.identity.id }]);
      const linked = await env.HYDRA.fixture({ action: "link", session, grant: mapping.grant });
      return Response.json({ linked });
    }
    if (url.pathname === "/fixture/legacy-auth") return env.LEGACY.fetch("http://localhost/oauth2/auth?response_type=token");
    if (url.pathname === "/fixture/state") return Response.json(await env.REGISTRATIONS.getByName("registration_fixture").state());
    if (url.pathname === "/fixture/barrier") return Response.json(await env.HYDRA.fixture(await request.json()));
    return env.HYDRA.fetch(request);
  },
};

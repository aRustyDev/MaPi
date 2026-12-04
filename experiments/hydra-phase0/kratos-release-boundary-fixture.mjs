import { SessionAuthority, SessionStore } from "./session-authority.mjs";
import { releaseKratosGrant } from "./kratos-release-boundary.mjs";
export { SessionStore };
export default {
  async fetch(request, env) {
    const { mode } = await request.json();
    const scope = { projectId: `p-${crypto.randomUUID()}`, orgId: "org", origin: "https://example.test", generation: 1 };
    let live = true, unavailable = false;
    const authority = new SessionAuthority(env.SESSIONS, async () => unavailable ? new Response(null, { status: 503 }) :
      Response.json({ active: live, id: "session-a", identity: { id: "identity-a", state: "active" }, expires_at: "2099-01-01T00:00:00Z" }));
    const handle = await authority.consume(scope, await authority.issue(scope, "synthetic-cookie"));
    const binding = { scope, handle, sessionId: "session-a", identityId: "identity-a" };
    if (mode === "inactive") await authority.revoke(scope, handle);
    if (mode === "unavailable") unavailable = true;
    const calls = [];
    const fence = { async settle(id, outcome) { calls.push(["settle", id, outcome]); return true; }, async release(id, epoch) { calls.push(["release", id, epoch]); return true; } };
    const resolver = {
      async lookup(session, grant) { calls.push(["lookup", session, grant]); return mode === "missing" ? null : { provider: "kratos", session, grant: mode === "mismatch" ? "grant_b" : grant, binding }; },
      async closeGrant(session, grant) { calls.push(["close", session, grant]); return true; },
    };
    const result = await releaseKratosGrant({ session: mode === "legacy" ? "sess_a" : "kratos_a", grant: "grant_a", attempt: "attempt_a", epoch: 1, fence, resolver, authority });
    return Response.json({ result, calls });
  },
};

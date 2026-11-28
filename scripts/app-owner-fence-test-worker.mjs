import { NextgenApplication } from "../worker/app.js";
import { initializeOwnerFence, freezeOwnerFence } from "../worker/owner-fence.js";
import { ProjectRegistry } from "../worker/registry.js";
export { ProjectRegistry };
export class MaintenanceRegistry extends ProjectRegistry {
  constructor(ctx, env) { super(ctx, { ...env, NEXTGEN_APPLICATION: env.MAINTENANCE_OWNER }); }
}

export class AppOwnerFenceTest extends NextgenApplication {
  constructor(ctx, env) {
    const fence = { closed: false, async sessionClosed() { return this.closed; } };
    super(ctx, { ...env, HYDRA_ISSUER_WORKER: fence, HYDRA_ISSUER: "https://owner.example/oauth/" + "placeholder" });
    this.testFence = fence;
  }
  armHydraLogout(issuer) { this.testFence.closed = true; this.env.HYDRA_ISSUER = issuer; }
  configureHydraIssuer(issuer) { this.env.HYDRA_ISSUER = issuer; }
  async arm(route) { initializeOwnerFence(this.ctx.storage, route); await this.ctx.storage.sync(); }
  freeze(route) { freezeOwnerFence(this.ctx.storage, route, "test-move"); }
  throttleCount() { return this.ctx.storage.sql.exec("SELECT COALESCE(SUM(count), 0) AS count FROM mapi_login_limits").one().count; }
  fenceSideEffects() {
    const sql = this.ctx.storage.sql;
    const columns = sql.exec("PRAGMA table_info(events)").toArray().map(({ name }) => `quote("${name.replaceAll('"', '""')}")`);
    return {
      throttle: sql.exec("SELECT key, CAST(window AS TEXT) AS window, count FROM mapi_login_limits ORDER BY key").toArray(),
      events: sql.exec(`SELECT ${columns.join(", ")} FROM events ORDER BY rowid`).toArray(),
    };
  }
}
export class MaintenanceOwner extends AppOwnerFenceTest {
  constructor(ctx, env) { super(ctx, { ...env, PROJECT_REGISTRY: env.MAINTENANCE_REGISTRY, NEXTGEN_APPLICATION: env.MAINTENANCE_OWNER, MAPI_MAINTENANCE: "1", MAPI_RECOVERY_EPOCH: "new-era" }); }
}
const reject = async (fn) => { try { await fn(); } catch { return; } throw Error("Expected rejection"); };
const rejectRecovery = async (fn) => {
  try { await fn(); } catch (error) { if (String(error).includes("Coordinated recovery is required")) return; throw error; }
  throw Error("Recovery bypassed the owner fence");
};
export default {
  async fetch(_request, env) {
    try {
      const origin = "https://owner.example";
      let owner = env.OWNER.getByName("application");
      const registry = env.PROJECT_REGISTRY.getByName("projects");
      await registry.reserve(origin, "application");
      const projectId = (await owner.provision("Owner fence test", origin, { projectId: null, origin, objectName: "application", generation: 1 })).projectId;
      await registry.activate(origin, "application", projectId);
      const route = { projectId, origin, objectName: "application", generation: 1 };
      await owner.addUser("before@example.com", "Password-before-123!", route);
      const before = await owner.testCounts();
      await owner.arm(route);
      const armedEffects = JSON.stringify(await owner.fenceSideEffects());
      await reject(() => owner.allowLogin("192.0.2.17"));
      if (JSON.stringify(await owner.fenceSideEffects()) !== armedEffects || JSON.stringify(await owner.testCounts()) !== JSON.stringify(before)) throw Error("Direct throttle call changed state on an armed owner");
      await reject(() => owner.addUser("cached-stale@example.com", "Password-stale-123!", { ...route, generation: 2 }));
      if (JSON.stringify(await owner.testCounts()) !== JSON.stringify(before)) throw Error("Cached owner accepted a stale write after arming");
      if (!(await owner.status(true, route)).ready || (await owner.status(true, { ...route, generation: 2 })).ready) throw Error("Runtime readiness did not enforce the route");
      await reject(() => owner.provision("Owner fence test", origin, { ...route, generation: 2 }));
      if ((await owner.provision("Owner fence test", origin, route)).projectId !== projectId) throw Error("Current route could not verify provisioning");
      await reject(() => owner.evict());
      owner = env.OWNER.getByName("application");
      if (!(await owner.admitLogin(route))) throw Error("Current route rejected");
      if (await owner.admitLogin({ ...route, generation: 2 })) throw Error("Stale route accepted");
      await reject(() => owner.addUser("bad@example.com", "Password-bad-123!", { ...route, generation: 2 }));
      if (JSON.stringify(await owner.testCounts()) !== JSON.stringify(before)) throw Error("Stale write changed data or audit");
      await owner.addUser("after@example.com", "Password-after-123!", route);
      const beforeLoginThrottle = await owner.throttleCount();
      const signedIn = await owner.login("before@example.com", "Password-before-123!", "192.0.2.1", route);
      if (signedIn.status !== 200 || !signedIn.cookie) throw Error("Authorized Go login failed");
      if (await owner.throttleCount() !== beforeLoginThrottle + 2) throw Error("Authorized login did not persist both throttle buckets");
      const session = await owner.session(signedIn.cookie, "read", "", route);
      if (session.status !== 200) throw Error("Authorized session read failed");
      const identity = { userId: session.data.user_id, sessionId: session.data.session_id };
      if (env.MAPI_HYDRA_ENABLED === "1") {
        if (!await owner.hydraSessionValid(identity, route)) throw Error("Live Hydra session rejected");
        const beforePreflight = JSON.stringify(await owner.testCounts());
        const beforePreflightEffects = JSON.stringify(await owner.fenceSideEffects());
        if (await owner.testHydraAdminPreflight("session", identity.sessionId, route) !== true ||
            await owner.testHydraAdminPreflight("user", identity.userId, route) !== true) throw Error("Administrative preflight failed");
        if (JSON.stringify(await owner.testCounts()) !== beforePreflight || JSON.stringify(await owner.fenceSideEffects()) !== beforePreflightEffects ||
            !await owner.hydraSessionValid(identity, route)) throw Error("Administrative preflight changed session, user or audit state");
        await reject(() => owner.testHydraAdminPreflight("session", identity.sessionId, { ...route, generation: 2 }));
        await reject(() => owner.testHydraAdminPreflight("invalid", identity.sessionId, route));
        await owner.failNextAudit();
        await reject(() => owner.testHydraAdminPreflight("session", identity.sessionId, route));
        if (JSON.stringify(await owner.testCounts()) !== beforePreflight || JSON.stringify(await owner.fenceSideEffects()) !== beforePreflightEffects ||
            !await owner.hydraSessionValid(identity, route)) throw Error("Failed administrative preflight changed session, user or audit state");
        for (const path of [`/api/v1/sessions/${identity.sessionId}`, `/api/v1/users/${identity.userId}`]) {
          const result = await owner.handleRequest({ method: "DELETE", url: origin + path, headers: {}, body: "", peer: "127.0.0.1" }, route);
          if (result.status !== 503) throw Error("Private mutation bypassed Hydra session fence");
        }
        const flowBypass = await owner.flowRequest({ method: "DELETE", url: origin + "/api/v1/sessions/me", headers: {}, body: "", peer: "127.0.0.1" }, route);
        if (flowBypass.status !== 403) throw Error("Private flow adapter allowed session deletion");
        if (!await owner.hydraSessionValid(identity, route)) throw Error("Rejected private mutation changed session");
        if (await owner.hydraSessionValid({ ...identity, userId: "user_other" }, route)) throw Error("Foreign Hydra subject accepted");
        if (await owner.hydraSessionValid(identity, { ...route, projectId: "project_other" })) throw Error("Foreign Hydra project accepted");
        if (await owner.hydraSessionValid(identity, { ...route, generation: 2 })) throw Error("Stale Hydra owner route accepted");
        if (await owner.hydraSessionValid({ ...identity, sessionId: "" }, route)) throw Error("Invalid Hydra session accepted");
      } else if (await owner.hydraSessionValid(identity, route)) throw Error("Disabled Hydra session check accepted");
      const beforeStaleAuth = await owner.testCounts();
      const beforeStaleEffects = JSON.stringify(await owner.fenceSideEffects());
      await reject(() => owner.login("before@example.com", "Password-before-123!", "192.0.2.1", { ...route, generation: 2 }));
      await reject(() => owner.session(signedIn.cookie, "read", "", { ...route, generation: 2 }));
      await reject(() => owner.allowLogin("192.0.2.18"));
      if (JSON.stringify(await owner.testCounts()) !== JSON.stringify(beforeStaleAuth) || JSON.stringify(await owner.fenceSideEffects()) !== beforeStaleEffects) throw Error("Stale auth changed data, audit, or throttle");
      if (env.MAPI_HYDRA_ENABLED === "1") {
        const csrf = await owner.session(signedIn.cookie, "csrf", "", route);
        await owner.configureHydraIssuer(`${origin}/oauth/${projectId}`);
        if ((await owner.session(signedIn.cookie, "unexpected", csrf.data.csrf_token, route)).status !== 400) throw Error("Unknown session operation accepted");
        if (csrf.status !== 200 || (await owner.session(signedIn.cookie, "logout", csrf.data.csrf_token, route)).status !== 503) throw Error("Unfenced direct logout was accepted");
        if (!await owner.hydraSessionValid(identity, route)) throw Error("Unfenced direct logout changed session");
        await owner.armHydraLogout(`${origin}/oauth/${projectId}`);
        if ((await owner.session(signedIn.cookie, "logout", csrf.data.csrf_token, route)).status !== 204) throw Error("Fenced session logout failed");
        if (await owner.hydraSessionValid(identity, route)) throw Error("Revoked Hydra session accepted");
      }
      const after = await owner.testCounts();
      if (after.users !== before.users + 1 || after.events <= before.events) throw Error("Authorized Go mutation did not write user and audit");
      await owner.freeze(route);
      if (await owner.hydraSessionValid(identity, route)) throw Error("Frozen Hydra owner accepted");
      const frozenEffects = JSON.stringify(await owner.fenceSideEffects());
      await reject(() => owner.addUser("frozen@example.com", "Password-frozen-123!", route));
      await reject(() => owner.login("before@example.com", "Password-before-123!", "192.0.2.1", route));
      await reject(() => owner.session(signedIn.cookie, "read", "", route));
      await reject(() => owner.allowLogin("192.0.2.19"));
      if (JSON.stringify(await owner.testCounts()) !== JSON.stringify(after) || JSON.stringify(await owner.fenceSideEffects()) !== frozenEffects) throw Error("Frozen write changed data, audit, or throttle");
      await reject(() => owner.evict());
      owner = env.OWNER.getByName("application");
      await reject(() => owner.addUser("restart@example.com", "Password-restart-123!", route));
      if (JSON.stringify(await owner.testCounts()) !== JSON.stringify(after)) throw Error("Frozen owner state changed after restart");
      const recovery = env.MAINTENANCE_OWNER.getByName("recovery");
      const maintenanceRegistry = env.MAINTENANCE_REGISTRY.getByName("projects");
      await maintenanceRegistry.reserve(origin, "recovery");
      const recoveryProject = (await recovery.provision("Recovery fence test", origin, { projectId: null, origin, objectName: "recovery", generation: 1 })).projectId;
      await maintenanceRegistry.activate(origin, "recovery", recoveryProject);
      const recoveryRoute = { projectId: recoveryProject, origin, objectName: "recovery", generation: 1 };
      await recovery.arm(recoveryRoute);
      await rejectRecovery(() => recovery.recover(recoveryRoute));
      await rejectRecovery(() => recovery.restore("test-bookmark", recoveryRoute));
      return Response.json({ ok: true });
    } catch (error) { return Response.json({ error: String(error) }, { status: 500 }); }
  },
};

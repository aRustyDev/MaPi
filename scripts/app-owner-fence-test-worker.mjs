import { NextgenApplication } from "../worker/app.js";
import { initializeOwnerFence, freezeOwnerFence } from "../worker/owner-fence.js";
import { ProjectRegistry as BaseProjectRegistry } from "../worker/registry.js";
export class ProjectRegistry extends BaseProjectRegistry {
  testRecoveryIntent(route, recoveryId, epoch, remove = false) {
    if (this.env.MAPI_LOCAL_TEST !== "1") throw Error("test control disabled");
    if (remove) this.ctx.storage.sql.exec("DELETE FROM mapi_recovery_intents WHERE project_id = ?", route.projectId);
    else this.ctx.storage.sql.exec("INSERT INTO mapi_recovery_intents VALUES (?, ?, ?, ?, ?, ?, ?)", route.projectId, recoveryId, route.origin, route.objectName, this.env.NEXTGEN_APPLICATION.idFromName(route.objectName).toString(), route.generation, epoch);
  }
}
export class MaintenanceRegistry extends ProjectRegistry {
  constructor(ctx, env) { super(ctx, { ...env, NEXTGEN_APPLICATION: env.MAINTENANCE_OWNER }); }
}

export class AppOwnerFenceTest extends NextgenApplication {
  constructor(ctx, env) {
    const fence = {
      closed: false, sessions: new Set(), history: [], fail: false,
      async sessionClosed(identity) { return this.closed || this.sessions.has(identity.sessionId); },
      async closeAdministrativeSession(identity) {
        this.sessions.add(identity.sessionId);
        if (this.fail) { this.fail = false; throw Error("lost fence acknowledgement"); }
        return 2;
      },
      async administrativeSessionNext(_identity, _jobId, cursor) { return this.history.filter(id => id > cursor).sort()[0] ?? ""; },
    };
    super(ctx, { ...env, HYDRA_ISSUER_WORKER: fence, HYDRA_ISSUER: "https://owner.example/oauth/" + "placeholder" });
    this.testFence = fence;
  }
  armHydraLogout(issuer) { this.testFence.closed = true; this.env.HYDRA_ISSUER = issuer; }
  configureHydraIssuer(issuer) { this.env.HYDRA_ISSUER = issuer; }
  loseNextCompletedAdminAck() { this.loseAdminAck = true; }
  async hydraAdminAdvance(...args) {
    const result = await super.hydraAdminAdvance(...args);
    if (result.done && this.loseAdminAck) { this.loseAdminAck = false; throw Error("lost completion acknowledgment"); }
    return result;
  }
  configureAdminFence(history, fail) { this.testFence.history = history; this.testFence.fail = fail; }
  administrativeFenceClosed(session) { return this.testFence.sessions.has(session); }
  testRecoveryEpoch(epoch) {
    this.ctx.storage.sql.exec("UPDATE mapi_recovery_epoch SET epoch = ?", epoch);
    this.env.MAPI_RECOVERY_EPOCH = epoch;
  }
  testLastOwner(project, user, remove = false) {
    const sql = this.ctx.storage.sql;
    if (remove) {
      sql.exec("DELETE FROM authz_assignments WHERE project_id = ? AND id = 'assignment_test_owner'", project);
      sql.exec("DELETE FROM authz_membership_edges WHERE project_id = ? AND set_id = 'team_test_owner'", project);
      sql.exec("DELETE FROM resource_scope_index WHERE project_id = ? AND resource_id = 'team_test_owner'", project);
      sql.exec("DELETE FROM teams WHERE project_id = ? AND id = 'team_test_owner'", project);
    } else {
      sql.exec("INSERT INTO teams (project_id, id, name, created_at, updated_at) VALUES (?, 'team_test_owner', 'test owner', 1, 1)", project);
      sql.exec("INSERT INTO resource_scope_index VALUES ('team_test_owner', 'team', ?, NULL, 1, 1)", project);
      sql.exec("INSERT INTO authz_membership_edges VALUES (?, 'user', ?, 'team', 'team_test_owner', 1)", project, user);
      sql.exec("INSERT INTO authz_assignments (id, project_id, catalog_id, principal_type, principal_id, object_type, relation, scope_kind, created_at, updated_at) VALUES ('assignment_test_owner', ?, 'cat_sys_1', 'team', 'team_test_owner', 'project', 'team', 'project', 1, 1)", project);
    }
  }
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
const rejectAdminJob = async (fn) => { try { await fn(); } catch (error) { if (String(error).includes("Hydra administrative deletion in progress")) return; throw error; } throw Error("Maintenance ignored the deletion job"); };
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
        await owner.addUser("delete@example.com", "Password-delete-123!", route);
        const one = await owner.login("delete@example.com", "Password-delete-123!", "192.0.2.20", route);
        const two = await owner.login("delete@example.com", "Password-delete-123!", "192.0.2.21", route);
        const first = (await owner.session(one.cookie, "read", "", route)).data;
        const second = (await owner.session(two.cookie, "read", "", route)).data;
        const token = "test-operator";
        await owner.configureHydraIssuer(`${origin}/oauth/${projectId}`);
        await reject(() => owner.hydraAdminBegin("wrong", "session", first.session_id, route));
        await owner.testLastOwner(projectId, first.user_id);
        if ((await owner.hydraAdminBegin(token, "user", first.user_id, route)).rejected !== "last_owner") throw Error("Last-owner preflight did not refuse deletion");
        if (await owner.administrativeFenceClosed(first.session_id) || !await owner.hydraSessionValid({ userId: first.user_id, sessionId: first.session_id }, route)) throw Error("Last-owner refusal affected the session fence");
        await owner.testLastOwner(projectId, first.user_id, true);
        await owner.configureAdminFence([], true);
        const sessionJob = await owner.hydraAdminBegin(token, "session", first.session_id, route);
        await reject(() => owner.hydraAdminStatus("wrong", route));
        const jobStatus = await owner.hydraAdminStatus(token, route);
        if (!jobStatus.active || jobStatus.kind !== "session" || jobStatus.id !== first.session_id || jobStatus.phase !== "sessions") throw Error("Administrative job status was not recoverable");
        const sessionIdentity = { issuer: `${origin}/oauth/${projectId}`, projectId, userId: "admin", sessionId: first.session_id };
        if (!await owner.hydraAdminIntent(sessionIdentity, sessionJob.jobId, false, route) ||
            await owner.hydraAdminIntent({ ...sessionIdentity, sessionId: "sess_other" }, sessionJob.jobId, false, route) ||
            await owner.hydraAdminIntent({ ...sessionIdentity, projectId: "proj_other" }, sessionJob.jobId, false, route) ||
            await owner.hydraAdminIntent(sessionIdentity, crypto.randomUUID(), false, route)) throw Error("Administrative session intent was not scoped");
        if (await owner.hydraSessionValid(identity, route)) throw Error("Deletion did not freeze grant admission");
        await rejectAdminJob(() => registry.beginProjectRecovery("test-control", origin, projectId, "admin-test-recovery", "admin-test-epoch"));
        await registry.testRecoveryIntent(route, "admin-test-recovery", "admin-test-epoch");
        await rejectAdminJob(() => owner.preFreezeRecovery("test-control", route, "admin-test-recovery", "admin-test-epoch"));
        await registry.testRecoveryIntent(route, "admin-test-recovery", "admin-test-epoch", true);
        await rejectAdminJob(() => registry.beginRelocation("test-control", origin, projectId, "admin-test-move"));
        await reject(() => owner.login("before@example.com", "Password-before-123!", "192.0.2.22", route));
        await reject(() => owner.hydraAdminBegin(token, "user", first.user_id, route));
        await reject(() => owner.hydraAdminAdvance(token, "session", first.session_id, sessionJob.jobId, route));
        if (!await owner.administrativeFenceClosed(first.session_id)) throw Error("Lost acknowledgement did not close fence");
        await reject(() => owner.evict());
        owner = env.OWNER.getByName("application");
        await owner.configureHydraIssuer(`${origin}/oauth/${projectId}`);
        if (await owner.hydraSessionValid(identity, route)) throw Error("Eviction lost the deletion lock");
        if ((await owner.hydraAdminBegin(token, "session", first.session_id, route)).jobId !== sessionJob.jobId) throw Error("Session deletion did not resume");
        await owner.hydraAdminAdvance(token, "session", first.session_id, sessionJob.jobId, route);
        await owner.hydraAdminAdvance(token, "session", first.session_id, sessionJob.jobId, route);
        const beforeFailedCommit = JSON.stringify(await owner.testCounts());
        const effectsBeforeFailedCommit = JSON.stringify(await owner.fenceSideEffects());
        await owner.failNextAudit();
        await reject(() => owner.hydraAdminAdvance(token, "session", first.session_id, sessionJob.jobId, route));
        if (JSON.stringify(await owner.testCounts()) !== beforeFailedCommit || JSON.stringify(await owner.fenceSideEffects()) !== effectsBeforeFailedCommit ||
            (await owner.hydraAdminBegin(token, "session", first.session_id, route)).jobId !== sessionJob.jobId) throw Error("Failed deletion commit did not retain a safe retry");
        await owner.loseNextCompletedAdminAck();
        await reject(() => owner.hydraAdminAdvance(token, "session", first.session_id, sessionJob.jobId, route));
        let done = (await owner.hydraAdminBegin(token, "session", first.session_id, route)).done;
        if ((await owner.hydraAdminStatus(token, route)).active) throw Error("Completed deletion still active");
        if (!(await owner.hydraAdminBegin(token, "session", first.session_id, route)).done || (await owner.hydraAdminStatus(token, route)).active) throw Error("Completed retry reopened the deletion job");
        await owner.testRecoveryEpoch("admin-recovery-test");
        const afterRecovery = await owner.hydraAdminBegin(token, "session", first.session_id, route);
        if (!afterRecovery.jobId || afterRecovery.done) throw Error("Earlier recovery epoch incorrectly suppressed deletion");
        let recoveryDone = false;
        for (let i = 0; i < 5 && !recoveryDone; i++) recoveryDone = (await owner.hydraAdminAdvance(token, "session", first.session_id, afterRecovery.jobId, route)).done;
        if (!recoveryDone) throw Error("Deletion did not complete in new recovery epoch");
        await owner.testRecoveryEpoch("0");
        if (!done || await owner.hydraSessionValid({ userId: first.user_id, sessionId: first.session_id }, route) ||
            !await owner.hydraSessionValid({ userId: second.user_id, sessionId: second.session_id }, route)) throw Error("Administrative session deletion affected wrong session");
        await owner.configureAdminFence(["sess_historical"], false);
        const userJob = await owner.hydraAdminBegin(token, "user", second.user_id, route);
        const historyIdentity = { issuer: `${origin}/oauth/${projectId}`, projectId, userId: second.user_id, sessionId: second.session_id };
        if (!await owner.hydraAdminIntent(historyIdentity, userJob.jobId, false, route) ||
            await owner.hydraAdminIntent({ ...historyIdentity, userId: "user_other" }, userJob.jobId, false, route)) throw Error("Administrative job identity was not scoped");
        const concurrent = await Promise.allSettled([
          owner.hydraAdminAdvance(token, "user", second.user_id, userJob.jobId, route),
          owner.hydraAdminAdvance(token, "user", second.user_id, userJob.jobId, route),
        ]);
        if (concurrent.some(result => result.status !== "fulfilled")) throw Error("Concurrent deletion retries failed");
        done = false;
        for (let i = 0; i < 12 && !done; i++) done = (await owner.hydraAdminAdvance(token, "user", second.user_id, userJob.jobId, route)).done;
        if (!done || !await owner.administrativeFenceClosed(second.session_id) || !await owner.administrativeFenceClosed("sess_historical") ||
            await owner.hydraSessionValid({ userId: second.user_id, sessionId: second.session_id }, route) ||
            !await owner.hydraSessionValid(identity, route)) throw Error("Administrative user deletion failed or affected another user");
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
      if (env.MAPI_HYDRA_ENABLED === "1") {
        const move = await registry.beginRelocation("test-control", origin, projectId, "admin-test-move");
        if (move.phase !== "moving") throw Error("Relocation did not resume after administrative deletion");
      } else await owner.freeze(route);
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

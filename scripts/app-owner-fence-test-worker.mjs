import { NextgenApplication } from "../worker/app.js";
import { initializeOwnerFence, freezeOwnerFence } from "../worker/owner-fence.js";
import { ProjectRegistry as BaseProjectRegistry } from "../worker/registry.js";
import { SessionFence } from "../experiments/hydra-phase0/session-fence.mjs";
import { hydraFenceName } from "../worker/hydra-fence-key.js";
export class ProjectTestFence extends SessionFence {}
export class ProjectRegistry extends BaseProjectRegistry {
  resolve(origin) {
    const route = super.resolve(origin);
    if (!this.pauseResolve) return route;
    this.pauseResolve = false;
    this.resolveWaiting = true;
    return new Promise(resolve => { this.resolveRelease = () => { this.resolveWaiting = false; resolve(route); }; });
  }
  pauseNextResolveForTest() { this.pauseResolve = true; }
  resolveWaitingForTest() { return this.resolveWaiting === true; }
  releaseResolveForTest() { if (!this.resolveRelease) throw Error("no paused resolve"); this.resolveRelease(); this.resolveRelease = null; }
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
      closed: false, sessions: new Set(), history: [], fail: false, pageOverride: null, pageCalls: 0,
      async sessionClosed(identity) { return this.closed || this.sessions.has(identity.sessionId); },
      async closeAdministrativeSession(identity) {
        this.sessions.add(identity.sessionId);
        if (this.fail) { this.fail = false; throw Error("lost fence acknowledgement"); }
        return 2;
      },
      async administrativeSessionNext(_identity, _jobId, cursor) { return this.history.filter(id => id > cursor).sort()[0] ?? ""; },
      async administrativeSessionPage(_identity, _jobId, cursor) { this.pageCalls++; return this.pageOverride ?? this.history.filter(id => id > cursor).sort().slice(0, 4); },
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
  configureAdminFence(history, fail) { this.testFence.history = history; this.testFence.fail = fail; this.testFence.pageCalls = 0; }
  overrideAdminPage(value) { this.testFence.pageOverride = value; }
  adminPageCalls() { return this.testFence.pageCalls; }
  failNextAdminFence() { this.testFence.fail = true; }
  adminCursorForTest() { return this.ctx.storage.sql.exec("SELECT cursor FROM mapi_hydra_admin_job WHERE singleton = 1").one().cursor; }
  administrativeFenceClosed(session) { return this.testFence.sessions.has(session); }
  setActiveMoveForTest(move) { this.ctx.storage.sql.exec("UPDATE mapi_owner_fence SET move_id = ? WHERE singleton = 1 AND state = 'active'", move); }
  testRecoveryEpoch(epoch) {
    this.ctx.storage.sql.exec("UPDATE mapi_recovery_epoch SET epoch = ?", epoch);
    this.env.MAPI_RECOVERY_EPOCH = epoch;
  }
  seedRetentionForTest(project) {
    this.ctx.storage.transactionSync(() => {
      for (let i = 0; i < 130; i++) {
        this.ctx.storage.sql.exec("INSERT INTO mapi_hydra_admin_completion VALUES (?, 'session', ?, ?)", project, `sess_retention_${i}`, i % 2 ? '0' : 'old-era');
      }
    });
  }
  setMalformedRetentionForTest(project, repair = false) {
    if (repair) this.ctx.storage.sql.exec("UPDATE mapi_hydra_admin_completion SET epoch = 'old-era' WHERE project_id = ? AND target = 'sess_bad_epoch'", project);
    else this.ctx.storage.sql.exec("INSERT INTO mapi_hydra_admin_completion VALUES (?, 'session', 'sess_bad_epoch', ?)", project, 'x'.repeat(129));
  }
  retentionCountsForTest() {
    return this.ctx.storage.sql.exec("SELECT epoch, COUNT(*) AS count FROM mapi_hydra_admin_completion GROUP BY epoch ORDER BY epoch").toArray();
  }
  setCompletionAgeForTest(project, target, elapsedMs) {
    this.ctx.storage.sql.exec("INSERT OR REPLACE INTO mapi_hydra_admin_completion_age VALUES (?, 'session', ?, '0', ?)", project, target, Date.now() - elapsedMs);
  }
  setCompletionTimestampForTest(project, target, value) { this.ctx.storage.sql.exec("UPDATE mapi_hydra_admin_completion_age SET completed_at=? WHERE project_id=? AND kind='session' AND target=? AND epoch='0'", value, project, target); }
  completionAgeForTest(project, target) {
    return this.ctx.storage.sql.exec("SELECT a.completed_at FROM mapi_hydra_admin_completion c LEFT JOIN mapi_hydra_admin_completion_age a ON a.project_id=c.project_id AND a.kind=c.kind AND a.target=c.target AND a.epoch=c.epoch WHERE c.project_id=? AND c.kind='session' AND c.target=? AND c.epoch='0'", project, target).toArray()[0] ?? null;
  }
  addLegacyCompletionForTest(project) { this.ctx.storage.sql.exec("INSERT INTO mapi_hydra_admin_completion VALUES (?, 'session', 'sess_legacy_age_test', '0')", project); }
  seedLegacyRetentionCursorForTest() {
    this.ctx.storage.sql.exec("CREATE TABLE mapi_hydra_admin_retention (singleton INTEGER PRIMARY KEY CHECK (singleton = 1), cursor INTEGER NOT NULL)");
    this.ctx.storage.sql.exec("INSERT INTO mapi_hydra_admin_retention VALUES (1, 1000000)");
  }
  changeRetentionEpochForTest() { this.ctx.storage.sql.exec("UPDATE mapi_hydra_admin_retention SET cursor = 1000000, epoch = 'previous-era' WHERE singleton = 1"); }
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
        const otherOrigin = "https://other-owner.example", otherName = "other-hydra";
        const other = env.OWNER.getByName(otherName);
        await registry.reserve(otherOrigin, otherName);
        const otherProject = (await other.provision("Other Hydra project", otherOrigin, { projectId: null, origin: otherOrigin, objectName: otherName, generation: 1 })).projectId;
        await registry.activate(otherOrigin, otherName, otherProject);
        const otherRoute = { projectId: otherProject, origin: otherOrigin, objectName: otherName, generation: 1 };
        await other.configureHydraIssuer(`${otherOrigin}/oauth/${otherProject}`);
        await other.addUser("other@example.com", "Password-other-123!", otherRoute);
        const otherLogin = await other.login("other@example.com", "Password-other-123!", "192.0.2.25", otherRoute);
        const otherIdentity = (await other.session(otherLogin.cookie, "read", "", otherRoute)).data;
        const sameSession = "sess_shared_test";
        const firstFence = env.TEST_HYDRA_FENCES.getByName(hydraFenceName({ projectId, sessionId: sameSession }));
        const otherFence = env.TEST_HYDRA_FENCES.getByName(hydraFenceName({ projectId: otherProject, sessionId: sameSession }));
        await firstFence.close(sameSession);
        if (!(await firstFence.state()).closed || (await otherFence.state()).closed) throw Error("Session fences crossed project boundaries");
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
        await owner.setActiveMoveForTest('moved-route-test');
        await registry.pauseNextResolveForTest();
        const stalePrune = owner.hydraAdminPrune(token, route).then(() => false, () => true);
        for (let i = 0; i < 100 && !await registry.resolveWaitingForTest(); i++) await new Promise(resolve => setTimeout(resolve, 5));
        if (!await registry.resolveWaitingForTest()) throw Error("Retention route check did not pause");
        const sessionJob = await owner.hydraAdminBegin(token, "session", first.session_id, route);
        await registry.releaseResolveForTest();
        if (!await stalePrune) throw Error("A stale route check pruned during an active deletion");
        await owner.setActiveMoveForTest(null);
        await reject(() => owner.hydraAdminPrune(token, route));
        if (!await other.hydraSessionValid({ userId: otherIdentity.user_id, sessionId: otherIdentity.session_id }, otherRoute)) throw Error("Another project's session was blocked by the deletion job");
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
        const historySessions = ["sess_historical", ...Array.from({ length: 8 }, (_, index) => `sess_history_${index}`)].sort();
        await owner.configureAdminFence(historySessions, false);
        const userJob = await owner.hydraAdminBegin(token, "user", second.user_id, route);
        const historyIdentity = { issuer: `${origin}/oauth/${projectId}`, projectId, userId: second.user_id, sessionId: second.session_id };
        if (!await owner.hydraAdminIntent(historyIdentity, userJob.jobId, false, route) ||
            await owner.hydraAdminIntent({ ...historyIdentity, userId: "user_other" }, userJob.jobId, false, route)) throw Error("Administrative job identity was not scoped");
        const concurrent = await Promise.allSettled([
          owner.hydraAdminAdvance(token, "user", second.user_id, userJob.jobId, route),
          owner.hydraAdminAdvance(token, "user", second.user_id, userJob.jobId, route),
        ]);
        if (concurrent.some(result => result.status !== "fulfilled")) throw Error("Concurrent deletion retries failed");
        for (let i = 0; i < 3 && (await owner.hydraAdminStatus(token, route)).phase !== "history"; i++) await owner.hydraAdminAdvance(token, "user", second.user_id, userJob.jobId, route);
        if ((await owner.hydraAdminStatus(token, route)).phase !== "history") throw Error("History phase not reached");
        const cursorBeforeFailure = await owner.adminCursorForTest();
        await owner.overrideAdminPage(["sess_z", "sess_a"]);
        await reject(() => owner.hydraAdminAdvance(token, "user", second.user_id, userJob.jobId, route));
        if (await owner.adminCursorForTest() !== cursorBeforeFailure) throw Error("Unsorted history page advanced the cursor");
        await owner.overrideAdminPage(null);
        await owner.failNextAdminFence();
        await reject(() => owner.hydraAdminAdvance(token, "user", second.user_id, userJob.jobId, route));
        if (await owner.adminCursorForTest() !== cursorBeforeFailure) throw Error("Partial batch advanced the durable cursor");
        done = false;
        for (let i = 0; i < 12 && !done; i++) done = (await owner.hydraAdminAdvance(token, "user", second.user_id, userJob.jobId, route)).done;
        if (!done || !await owner.administrativeFenceClosed(second.session_id) || !await owner.administrativeFenceClosed("sess_historical") ||
            await owner.hydraSessionValid({ userId: second.user_id, sessionId: second.session_id }, route) ||
            !await owner.hydraSessionValid(identity, route)) throw Error("Administrative user deletion failed or affected another user");
        for (const sessionId of historySessions) if (!await owner.administrativeFenceClosed(sessionId)) throw Error("Administrative history batch skipped a fence");
        if (await owner.adminPageCalls() !== 6) throw Error("Administrative history paging was not bounded or retried as expected");
        await owner.configureAdminFence([], false);
        const foreignJob = await owner.hydraAdminBegin(token, "user", otherIdentity.user_id, route);
        done = false;
        for (let i = 0; i < 8 && !done; i++) done = (await owner.hydraAdminAdvance(token, "user", otherIdentity.user_id, foreignJob.jobId, route)).done;
        if (!done || !await other.hydraSessionValid({ userId: otherIdentity.user_id, sessionId: otherIdentity.session_id }, otherRoute)) throw Error("Foreign project target affected another owner");
        await owner.setMalformedRetentionForTest(projectId);
        const beforeCorruptRetention = JSON.stringify(await owner.retentionCountsForTest());
        await reject(() => owner.hydraAdminPrune(token, route));
        if (JSON.stringify(await owner.retentionCountsForTest()) !== beforeCorruptRetention) throw Error("Malformed retention epoch changed records");
        await owner.setMalformedRetentionForTest(projectId, true);
        await owner.seedRetentionForTest(projectId);
        await owner.seedLegacyRetentionCursorForTest();
        const beforeRetention = await owner.retentionCountsForTest();
        const currentRecords = beforeRetention.find(row => row.epoch === '0').count;
        await reject(() => owner.hydraAdminPrune("wrong", route));
        let retentionDone = false, retentionCalls = 0;
        while (!retentionDone && retentionCalls++ < 8) {
          const page = await owner.hydraAdminPrune(token, route);
          if (page.scanned > 64 || page.deleted > page.scanned) throw Error("Retention page exceeded its bound");
          if (retentionCalls === 1 && page.scanned !== 64) throw Error("Legacy retention cursor was not reset");
          if (retentionCalls === 2 && page.scanned !== 64) throw Error("Retention cursor was not reset for a changed epoch");
          retentionDone = page.done;
          if (retentionCalls === 1) { await owner.changeRetentionEpochForTest(); await reject(() => owner.evict()); owner = env.OWNER.getByName("application"); await owner.configureHydraIssuer(`${origin}/oauth/${projectId}`); }
        }
        const afterRetention = await owner.retentionCountsForTest();
        if (!retentionDone || afterRetention.some(row => row.epoch !== '0') || afterRetention.find(row => row.epoch === '0')?.count !== currentRecords ||
            !(await owner.hydraAdminBegin(token, "session", first.session_id, route)).done) throw Error("Retention removed current markers or failed to resume");
        await owner.setCompletionAgeForTest(projectId, first.session_id, 91 * 24 * 60 * 60 * 1000);
        await owner.setCompletionAgeForTest(projectId, "sess_retention_1", 89 * 24 * 60 * 60 * 1000);
        await owner.addLegacyCompletionForTest(projectId);
        let policyDone = false, initialized = 0;
        for (let i = 0; i < 8 && !policyDone; i++) {
          const page = await owner.hydraAdminPrune(token, route);
          if (page.scanned > 64 || page.deleted > page.scanned) throw Error("Policy cleanup exceeded its bound");
          initialized += page.initialized; policyDone = page.done;
        }
        if (!policyDone || initialized < 1 || await owner.completionAgeForTest(projectId, first.session_id) !== null ||
            !await owner.completionAgeForTest(projectId, "sess_retention_1") || !await owner.completionAgeForTest(projectId, "sess_legacy_age_test")) throw Error("Current-epoch retention policy failed");
        const expiredRetry = await owner.hydraAdminBegin(token, "session", first.session_id, route);
        if (!expiredRetry.jobId || expiredRetry.done) throw Error("Expired completion was not retried");
        let retryDone = false;
        for (let i = 0; i < 5 && !retryDone; i++) retryDone = (await owner.hydraAdminAdvance(token, "session", first.session_id, expiredRetry.jobId, route)).done;
        if (!retryDone || !(await owner.hydraAdminBegin(token, "session", first.session_id, route)).done) throw Error("Expired completion retry did not complete idempotently");
        for (const invalid of [-1, 1.5, "x".repeat(100000)]) {
          await owner.setCompletionTimestampForTest(projectId, "sess_legacy_age_test", invalid);
          const beforeBadTimestamp = JSON.stringify(await owner.retentionCountsForTest());
          let timestampRejected = false;
          for (let i = 0; i < 8; i++) { try { if ((await owner.hydraAdminPrune(token, route)).done) break; } catch { timestampRejected = true; break; } }
          if (!timestampRejected || JSON.stringify(await owner.retentionCountsForTest()) !== beforeBadTimestamp) throw Error("Malformed completion timestamp was accepted");
        }
        await owner.setCompletionAgeForTest(projectId, "sess_legacy_age_test", 0);
        const largeHistory = Array.from({length: 256}, (_, i) => `sess_large_${String(i).padStart(4, '0')}`);
        await owner.configureAdminFence(largeHistory, true);
        const largeJob = await owner.hydraAdminBegin(token, "user", "user_large_synthetic", route);
        let largeDone = false, largeCalls = 0, observedFailure = false;
        while (!largeDone && largeCalls++ < 80) {
          try { largeDone = (await owner.hydraAdminAdvance(token, "user", "user_large_synthetic", largeJob.jobId, route)).done; }
          catch { if (observedFailure) throw Error("Large deletion failed twice"); observedFailure = true; }
          if (largeCalls === 32 && !await other.hydraSessionValid({ userId: otherIdentity.user_id, sessionId: otherIdentity.session_id }, otherRoute)) throw Error("Large deletion affected another project");
        }
        if (!largeDone || !observedFailure || (await owner.adminPageCalls()) !== 66) throw Error(`Large deletion failed to resume bounded history pages: done=${largeDone}, failure=${observedFailure}, pages=${await owner.adminPageCalls()}`);
        for (const id of largeHistory) if (!await owner.administrativeFenceClosed(id)) throw Error("Large deletion omitted a historical session");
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
    } catch (error) { return Response.json({ error: String(error), stack: error?.stack }, { status: 500 }); }
  },
};

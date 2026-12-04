// Local-only fixture: real Issuer constructor and alarm, synthetic mint rows.
import { Issuer } from "./worker.js";
import { bindGrant, reserveAttempt, commitAttempt, grantIdentity, quarantineGrant } from "./issuer-fence.js";
import { recoveryAllowsGrant } from "./mint-recovery-cutoff.js";
import { recordAuthorizationReceipt, releaseAuthorizationReceipt } from "./authorization-receipt.js";

const issuer = "https://issuer.example/oauth/example";
const identity = { issuer, projectId: "example", subject: "alice", sessionId: "session", clientId: "client", routeGeneration: 1 };
const check = (value, why) => { if (!value) throw Error(why); };
export class RecoveryIssuerTest extends Issuer {
  constructor(ctx, env) {
    super(ctx, env);
    // The release class keeps its raw callable as an RPC-hidden own property.
    this.invoke = this.testInvoke.bind(this);
  }
  async seed(mode) {
    this.initialize(issuer);
    const sql = this.ctx.storage.sql;
    sql.exec("CREATE TABLE IF NOT EXISTS fixture_recovery (mode TEXT NOT NULL, alarms INTEGER NOT NULL)");
    sql.exec("INSERT INTO fixture_recovery VALUES (?, 0)", mode);
    if (mode === "crash") {
      check(bindGrant(this.ctx.storage, identity, "crash-grant"), "crash binding failed");
      check(quarantineGrant(this.ctx.storage, { grantId: "crash-grant", clientId: "client", subject: "alice" }), "crash cleanup not queued");
      // Simulate interruption after durable queue commit but before setAlarm.
      await this.ctx.storage.deleteAlarm();
      return true;
    }
    const total = mode === "manual" ? 65 : 1;
    for (let i = 0; i < total; i++) {
      const grant = `grant-${String(i).padStart(3, "0")}`;
      check(bindGrant(this.ctx.storage, identity, grant), "fixture binding failed");
      check(reserveAttempt(this.ctx.storage, grant, `attempt-${grant}`, "refresh", 1), "fixture reservation failed");
      check(commitAttempt(this.ctx.storage, `attempt-${grant}`, grant, 1), "fixture commit failed");
    }
    if (mode === "manual" || mode === "legacy") {
      check(bindGrant(this.ctx.storage, identity, "reserved"), "reserved binding failed");
      check(reserveAttempt(this.ctx.storage, "reserved", "attempt-reserved", "refresh", 1), "reserved fixture failed");
      check(bindGrant(this.ctx.storage, identity, "fresh"), "fresh binding failed");
      const fresh = { ...identity, grantId: "fresh" };
      check(this.ctx.storage.transactionSync(() => recordAuthorizationReceipt(this.ctx.storage, "fresh-authorization", fresh)) === 1, "fresh receipt failed");
      check(releaseAuthorizationReceipt(this.ctx.storage, "fresh-authorization", fresh, 1), "fresh receipt release failed");
    } else {
      const due = Date.now() + 10_000;
      await this.ctx.storage.setAlarm(due);
      return due;
    }
    return true;
  }
  async alarm() {
    const sql = this.ctx.storage.sql;
    const [fixture] = sql.exec("SELECT mode FROM fixture_recovery").toArray();
    sql.exec("UPDATE fixture_recovery SET alarms = alarms + 1");
    if (fixture.mode === "automatic" || fixture.mode === "crash") await super.alarm();
    // The manual scenario explicitly calls the real alarm method in steps,
    // preventing ambient alarm delivery from racing the pre-admission check.
  }
  step() { return super.alarm(); }
  async verifyAuthority() { return "active"; }
  testInvoke(_issuer, request, preflight = false) {
    // Test only: preflight produces the private, validated identity that
    // Hydra normally returns, while actual super.token() handles admission.
    if (request.path !== "/oauth2/token") throw Error("unexpected test invoke");
    const grantId = new URLSearchParams(request.body).get("fixture_grant");
    if (preflight) return { ok: true, grantId, clientId: "client", subject: "alice", grantType: "refresh_token" };
    this.mutationCalls = (this.mutationCalls ?? 0) + 1;
    return { status: 400, headers: {}, body: "" };
  }
  async tokenProbe(grantId) {
    const before = this.mutationCalls ?? 0;
    const response = await super.token(issuer, { method: "POST", path: "/oauth2/token", headers: {}, body: `fixture_grant=${grantId}` });
    return { status: response.status, mutations: (this.mutationCalls ?? 0) - before };
  }
  snapshot() {
    const sql = this.ctx.storage.sql;
    return {
      cutoff: sql.exec("SELECT cutoff FROM mapi_mint_recovery WHERE id = 1").one().cutoff,
      settlementBarrier: sql.exec("SELECT state FROM mapi_mint_settlement_barrier WHERE id = 1").one().state,
      states: sql.exec("SELECT state, count(*) AS n FROM mapi_mint_attempt GROUP BY state ORDER BY state").toArray(),
      jobs: sql.exec("SELECT done, count(*) AS n FROM mapi_grant_cleanup GROUP BY done ORDER BY done").toArray(),
      reservedOpen: !!grantIdentity(this.ctx.storage, "reserved"),
      reservedAllowed: recoveryAllowsGrant(this.ctx.storage, "reserved"),
      pendingAllowed: recoveryAllowsGrant(this.ctx.storage, "grant-064"),
      freshOpen: !!grantIdentity(this.ctx.storage, "fresh"),
      fixture: sql.exec("SELECT mode, alarms FROM fixture_recovery").one(),
    };
  }
}
// The same real Issuer class with no trusted fresh-namespace attestation.
export class RecoveryIssuerLegacyTest extends RecoveryIssuerTest {
  constructor(ctx, env) { super(ctx, { ...env, MAPI_HYDRA_NEW_ISOLATED_NAMESPACE: "0" }); }
}
export default { async fetch(request, env) {
  try {
    const { name, op, args = [] } = await request.json();
    if (!["seed", "snapshot", "tokenProbe", "step"].includes(op) || !["manual", "automatic", "legacy", "crash"].includes(name)) return new Response(null, { status: 404 });
    const namespace = name === "legacy" ? env.ISSUER_LEGACY : env.ISSUER;
    return Response.json((await namespace.getByName(name)[op](...args)) ?? true);
  } catch (error) { return Response.json({ fixtureError: String(error) }, { status: 500 }); }
} };

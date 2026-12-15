import { DurableObject } from "cloudflare:workers";
import { initializeFence, bindGrant, reserveAttempt, commitAttempt, attemptStatus, grantIdentity, pendingCleanup, cleanupGrant } from "./issuer-fence.js";
import { captureMintRecoveryCutoff } from "./mint-recovery-cutoff.js";
import { initializeMintSettlementBarrier, markMintSettlementDrained, settleFencedMintRecoveryBatch } from "./mint-settlement-barrier.js";

const base = { issuer: "https://issuer.example/oauth/project", projectId: "project", subject: "alice", clientId: "client", routeGeneration: 1 };
function check(condition, message) { if (!condition) throw Error(message); }

export class SettlementTest extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      ctx.storage.transactionSync(() => initializeFence(ctx.storage));
      this.barrier = initializeMintSettlementBarrier(ctx.storage, { newIsolatedNamespace: true });
      this.cutoff = captureMintRecoveryCutoff(ctx.storage);
    });
  }
  seed() {
    const s = this.ctx.storage;
    check(this.barrier === "ready" && this.cutoff === 0, "new namespace not ready");
    s.sql.exec("CREATE TABLE test_credential (grant_id TEXT NOT NULL)");
    s.transactionSync(() => {
      for (let i = 0; i < 129; i++) {
        const grant = `g-${String(i).padStart(3, "0")}`;
        check(bindGrant(s, { ...base, sessionId: "a" }, grant), "grant bind failed");
      }
      check(bindGrant(s, { ...base, sessionId: "b" }, "neighbor"), "neighbor bind failed");
    });
    for (let i = 0; i < 129; i++) {
      const grant = `g-${String(i).padStart(3, "0")}`;
      check(reserveAttempt(s, grant, `old-${grant}`, "refresh", 1), "reservation failed");
    }
    return true;
  }
  state() {
    const s = this.ctx.storage;
    return { barrier: this.barrier, cutoff: this.cutoff,
      reserved: s.sql.exec("SELECT COUNT(*) AS n FROM mapi_mint_attempt WHERE state = 'reserved'").one().n,
      cancelled: s.sql.exec("SELECT COUNT(*) AS n FROM mapi_mint_attempt WHERE state = 'cancelled'").one().n,
      credentials: s.sql.exec("SELECT COUNT(*) AS n FROM test_credential").one().n,
      neighbor: !!grantIdentity(s, "neighbor") };
  }
  // Simulate an old event paused before its synchronous transaction. It can
  // continue CPU work after fencing, but the old commit must not persist.
  async pausedOldEvent() {
    this.waiting = true;
    await new Promise(resolve => { this.resumeEvent = resolve; });
    try {
      this.ctx.storage.transactionSync(() => {
        this.ctx.storage.sql.exec("INSERT INTO test_credential VALUES ('g-000')");
        if (!commitAttempt(this.ctx.storage, "old-g-000", "g-000", 1)) throw Error("fenced");
      });
      return "unexpected-commit";
    } catch (error) { if (error.message === "fenced") return "fenced"; throw error; }
  }
  isWaiting() { return this.waiting === true; }
  resume() { this.resumeEvent(); return true; }
  settle() { return settleFencedMintRecoveryBatch(this.ctx.storage, 32); }
  cleanup() {
    const s = this.ctx.storage;
    const jobs = pendingCleanup(s, 100);
    for (const job of jobs) check(cleanupGrant(s, job.grant_id, job.epoch, grant => { s.sql.exec("DELETE FROM test_credential WHERE grant_id = ?", grant); return true; }), "cleanup failed");
    return jobs.length;
  }
}

export class LegacySettlementTest extends DurableObject {
  seed() {
    const s = this.ctx.storage;
    initializeFence(s);
    s.sql.exec("CREATE TABLE mapi_issuer_identity (issuer TEXT NOT NULL)");
    check(bindGrant(s, { ...base, sessionId: "legacy" }, "legacy"), "legacy bind failed");
    check(reserveAttempt(s, "legacy", "legacy-attempt", "code", 1), "legacy reservation failed");
    check(initializeMintSettlementBarrier(s) === "pending", "legacy barrier not pending");
    captureMintRecoveryCutoff(s);
    let rejected = false;
    try { settleFencedMintRecoveryBatch(s); } catch (error) { rejected = error.message === "mint settlement barrier not ready"; }
    check(rejected && attemptStatus(s, "legacy-attempt").state === "reserved", "unproven legacy settlement allowed");
    return true;
  }
  drained() {
    const s = this.ctx.storage;
    check(markMintSettlementDrained(s, { priorVersionsDrained: true, priorEventsSettled: true, evidenceId: "synthetic-drain" }), "drain marker failed");
    check(settleFencedMintRecoveryBatch(s).cancelled === 1, "legacy reservation not settled");
    check(attemptStatus(s, "legacy-attempt").state === "cancelled", "wrong legacy terminal state");
    return true;
  }
}

export default { async fetch(request, env) {
  try {
    const { op } = await request.json();
    const target = op.startsWith("legacy-") ? env.LEGACY.getByName("legacy") : env.TEST.getByName("issuer");
    const operation = op.startsWith("legacy-") ? op.slice(7) : op;
    if (!["seed", "state", "pausedOldEvent", "isWaiting", "resume", "settle", "cleanup", "drained"].includes(operation)) return new Response(null, { status: 404 });
    return Response.json(await target[operation]());
  } catch (error) { return new Response(String(error), { status: 500 }); }
} };

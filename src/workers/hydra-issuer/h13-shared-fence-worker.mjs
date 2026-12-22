// Local H13 control. Use one real SQLite fence and issuer orchestration.
// Preflight, the mint and Session outcomes are synthetic. No serving adapters.
import { DurableObject } from "cloudflare:workers";
import { orchestrateToken } from "./token-orchestration.js";
import {
  initializeFence, bindGrant, grantIdentity, reserveAttemptInTransaction,
  commitAttempt, attemptStatus, denyAttempt, quarantineGrant, pendingCleanup,
  releaseAttemptDecision, claimRefreshReuse, claimConcurrentRefreshReuse, confirmRefreshClosure, cleanupGrant, quarantinedReuseAllowed,
} from "./issuer-fence.js";

const identity = {
  issuer: "https://issuer.example.test/oauth/project", projectId: "project", subject: "user",
  clientId: "client", sessionId: "session", routeGeneration: 1,
};
const request = { method: "POST", path: "/oauth2/token", headers: {}, body: "grant_type=refresh_token" };

export class Race extends DurableObject {
  snapshot() {
    const storage = this.ctx.storage;
    return {
      attempt: attemptStatus(storage, "a")?.state,
      open: !!grantIdentity(storage, "g"),
      neighbor: !!grantIdentity(storage, "other"),
      pending: pendingCleanup(storage).length,
      released: storage.sql.exec("SELECT count(*) AS n FROM mapi_mint_attempt WHERE state='released'").one().n,
    };
  }

  // Reissue after an actual runtime restart. No in-memory queue survives.
  // The persisted grant must reject every contender without calling Session.
  async replayClosed(useReceipt) {
    const storage = this.ctx.storage;
    let checks = 0, invokes = 0;
    const replay = () => orchestrateToken({ issuer: identity.issuer, request }, {
      preflight: () => ({ ...identity, grantId: "g", ok: true, inactive: true, grantType: "refresh_token" }),
      lookupGrant: id => grantIdentity(storage, id),
      ...(useReceipt && {claimRefreshReuse: key => claimRefreshReuse(storage, key, () => true)}),
      verify: () => { checks++; return "active"; },
      quarantineGrant: grant => quarantineGrant(storage, grant),
      invoke: () => { invokes++; throw Error("unexpected mint"); },
    });
    const replies = await Promise.all(Array.from({length: 7}, replay));
    return { checks, invokes, statuses: replies.map(r => r.status),
      tokenResponses: replies.filter(r => Object.hasOwn(JSON.parse(r.body), "access_token")).length,
      after: this.snapshot() };
  }

  async run(scenario, faults) {
    const storage = this.ctx.storage;
    storage.transactionSync(() => {
      initializeFence(storage);
      for (const id of ["g", "other"]) {
        if (!bindGrant(storage, identity, id)) throw Error("bind failed");
      }
    });
    const readback = scenario.startsWith("readback-");
    // Pause after the receipt commits. Withhold final approval until all
    // same-grant reuse calls have finished, even in the late-allow control.
    let committed, resume;
    const atFence = new Promise(resolve => { committed = resolve; });
    const proceed = new Promise(resolve => { resume = resolve; });
    let reuseChecks = 0, lostReplies = 0, schedules = 0, reuseInvokes = 0;
    const receipts = scenario.startsWith("receipt-");
    const concurrent = scenario.startsWith("receipt-concurrent-");
    // A code mint must not suppress the independent refresh reuse RPC.
    const code = scenario.startsWith("receipt-code-");
    const mode = scenario.replace(/^receipt-code-/, "receipt-");
    const schedule = () => {
      schedules++;
      return !scenario.endsWith("-no-wakeup");
    };
    const authority = [];
    const check = async (fault, value, slot) => {
      const reply = await this.env.AUTHORITY.fetch("http://fixture/", {
        method:"POST", body:JSON.stringify({fault, identity:value, slot}),
      });
      const row = await reply.json();
      if (!reply.ok || row.slot !== slot) throw Error("uncorrelated authority result");
      authority.push(row);
      return row.result;
    };
    const call = (inactive, reuseReply = "inactive", lane = 0) => {
      let checks = 0;
      const grantType = code && !inactive ? "authorization_code" : "refresh_token";
      return orchestrateToken({ issuer: identity.issuer, request: {...request, body:"grant_type=" + grantType} }, {
        preflight: () => ({ ...identity, grantId: "g", ok: true, inactive, grantType }),
        lookupGrant: id => grantIdentity(storage, id),
        ...(receipts && {
          async claimRefreshReuse(key) {
            const claim = concurrent ? claimConcurrentRefreshReuse : claimRefreshReuse;
            const result = await claim(storage, key, schedule);
            if (scenario === "receipt-concurrent-lost" || scenario === "receipt-concurrent-read-fault" ||
                mode === "receipt-all-lost" || mode === "receipt-read-fault" ||
                ((mode === "receipt-lost" || faults?.[lane] === "quarantine") &&
                 lane === 1 && result?.state === (code ? "claimed" : "closed"))) {
              lostReplies++;
              throw Error("lost claim acknowledgement");
            }
            return result;
          },
          confirmRefreshClosure(key) {
            if (scenario.endsWith("-read-fault")) throw Error("unavailable receipt");
            return confirmRefreshClosure(storage, key, schedule);
          },
        }),
        async verify(value) {
          if (inactive) {
            reuseChecks++;
            return faults ? check(faults[lane], value, lane * 2) : reuseReply;
          }
          if (++checks === 1) return faults ? check("healthy", value, 0) : "active";
          committed();
          await proceed;
          if (faults) return check(faults[0], value, 1);
          return ["lost", "receipt-both", "receipt-final", "receipt-concurrent-final"].includes(mode) ? "unavailable" : "active";
        },
        attemptId: () => "a",
        reserve: () => true, // defer the actual reservation to the transaction below
        invoke: (_, fence, permit) => storage.transactionSync(() => {
          if (permit) {
            if (!quarantinedReuseAllowed(storage, permit)) throw Error("stale reuse");
            reuseInvokes++;
            return {status: 400, body: '{"error":"invalid_grant"}'};
          }
          const { grantId, attemptId, kind, epoch } = fence;
          if (!reserveAttemptInTransaction(storage, grantId, attemptId, kind, epoch) ||
              !commitAttempt(storage, attemptId, grantId, epoch)) throw Error("failed mint");
          return {status: 200, body: '{"access_token":"fixture"}'};
        }),
        attemptStatus: id => attemptStatus(storage, id),
        responseDigest: () => "a".repeat(96),
        deny: (...args) => denyAttempt(storage, ...args),
        quarantineGrant: grant => {
          if (scenario === "quarantine-fault" && reuseChecks === 1) throw Error("injected storage failure");
          const result = quarantineGrant(storage, grant);
          // The write commits, but its caller never sees the acknowledgement.
          // The baseline leaves confirmation to the next contender.
          if (inactive && (readback || scenario === "quarantine-replies-lost" ||
              (scenario === "quarantine-reply-lost" && lostReplies === 0))) {
            lostReplies++;
            // Local recovery experiment. A missing grant alone says nothing
            // about closure. Require the exact issuer, credential and matching
            // cleanup epoch before acknowledging this already-committed write.
            if (readback) {
              if (scenario === "readback-unavailable") throw Error("read failed");
              const client = scenario === "readback-foreign" ? "other-client" : grant.clientId;
              const rows = storage.sql.exec(`SELECT 1 FROM mapi_grant_binding g
                JOIN mapi_grant_cleanup c ON g.grant_id=c.grant_id AND g.epoch=c.epoch
                WHERE g.issuer=? AND g.grant_id=? AND g.subject=? AND g.client_id=?
                  AND g.closed=1 AND c.done=0`,
                identity.issuer, grant.grantId, grant.subject, client).toArray();
              return rows.length === 1;
            }
            throw Error("lost reply");
          }
          return result;
        },
        release: (id, grant, epoch) => releaseAttemptDecision(storage, id, grant, epoch, () => true),
      });
    };
    const pending = call(false);
    await Promise.race([atFence, pending.then(() => { throw Error("missing post-commit check"); })]);
    const before = this.snapshot();
    const reuse = [];
    if (scenario === "staggered") {
      // This first unresolved check must quarantine the grant before we
      // admit the remaining requests. They can now see definitive closure.
      reuse.push(await call(true, "unavailable"));
    }
    // A same-grant contender waits for its predecessor, then performs its own
    // preflight and durable read. Never share a denial or mint result. A lost
    // quarantine must leave the next contender able to recheck the authority.
    const queued = readback || ["queued", "quarantine-fault", "quarantine-reply-lost", "quarantine-replies-lost"].includes(scenario);
    if (queued) {
      let tail = Promise.resolve();
      const admit = () => {
        const current = tail.then(() => call(true, "unavailable"));
        tail = current.then(() => {}, () => {});
        return current;
      };
      reuse.push(...await Promise.all(Array.from({length:7}, admit)));
    } else if (scenario !== "healthy") {
      const reply = ["staggered", "overlap", "receipt-overlap", "receipt-both"].includes(mode)
        ? "unavailable" : mode === "receipt-active" ? "active" : "inactive";
      reuse.push(...await Promise.all(Array.from({length: 7 - reuse.length}, (_, i) => call(true, reply, i + 1))));
    }
    resume();
    const results = [await pending, ...reuse];
    if (receipts && results.some(r => r.headers["Cache-Control"]?.[0] !== "no-store" ||
        r.body !== JSON.stringify({error: r.status === 400 ? "invalid_grant" : "temporarily_unavailable"}))) {
      throw Error("unexpected public denial");
    }
    return { before, after: this.snapshot(), ...(queued || receipts ? {reuseChecks, lostReplies} : {}),
      ...(receipts ? {schedules, reuseInvokes} : {}), ...(faults ? {authority} : {}), statuses: results.map(r => r.status),
      tokenResponses: results.filter(r => Object.hasOwn(JSON.parse(r.body), "access_token")).length };
  }

  async nonCollision(kind) {
    const storage = this.ctx.storage;
    storage.transactionSync(() => {
      initializeFence(storage);
      for (const id of ["g", "other"]) bindGrant(storage, identity, id);
      const id = kind === "neighbor" ? "other" : "g";
      reserveAttemptInTransaction(storage, id, "a", kind === "code" ? "code" : "refresh", 1);
      if (kind !== "reserved") commitAttempt(storage, "a", id, 1);
    });
    if (kind === "released") releaseAttemptDecision(storage, "a", "g", 1, () => true);
    if (kind === "epoch") storage.sql.exec("UPDATE mapi_mint_attempt SET epoch=2");
    const result = await claimRefreshReuse(storage, {...identity, grantId:"g"}, () => {
      if (kind === "settled-during-wake") denyAttempt(storage, "a", "g", 1);
      if (kind === "crossed-route") storage.sql.exec("UPDATE mapi_grant_binding SET route_generation=2 WHERE grant_id='g'");
      if (kind === "lost-cleanup") storage.sql.exec("DELETE FROM mapi_grant_cleanup");
      if (kind === "crossed-epoch") storage.sql.exec("UPDATE mapi_grant_cleanup SET epoch=2");
      return true;
    });
    return {state:result?.state ?? null, neighbor:!!grantIdentity(storage, "other")};
  }

  async receiptControls() {
    const storage = this.ctx.storage;
    const key = { issuer: identity.issuer, grantId: "g", subject: identity.subject, clientId: identity.clientId };
    let wakes = 0;
    const claim = override => claimConcurrentRefreshReuse(storage, {...key, ...override}, () => { wakes++; return true; });
    if (await confirmRefreshClosure(storage, {...key, grantId:"other"}, () => true)) throw Error("open neighbor");
    for (const override of [{grantId:"missing"}, {issuer:"other"}, {clientId:"other"}, {subject:"other"}]) {
      if (await claim(override) !== null) throw Error("crossed receipt");
    }
    const sql = storage.sql;
    const prior = await claim({});
    if (!cleanupGrant(storage, "g", 1, () => true)) throw Error("cleanup failed");
    const done = await claim({});
    sql.exec("UPDATE mapi_grant_cleanup SET epoch=2 WHERE grant_id='g'");
    const stale = await claim({});
    sql.exec("DELETE FROM mapi_grant_cleanup WHERE grant_id='g'");
    const missing = await claim({});
    return {prior, done, stale, missing, wakes, after:this.snapshot()};
  }
}

export default {
  async fetch(request, env) {
    const {scenario, read, faults} = await request.json();
    const stub = env.TEST.getByName(scenario);
    if (read === "replay") return Response.json(await stub.replayClosed(scenario.startsWith("receipt-")));
    if (read === "noncollision") return Response.json(await stub.nonCollision(scenario));
    if (read === "controls") return Response.json(await stub.receiptControls());
    return Response.json(read ? await stub.snapshot() : await stub.run(scenario, faults));
  },
};

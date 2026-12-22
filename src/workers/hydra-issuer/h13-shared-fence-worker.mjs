// Local H13 control. Use one real SQLite fence and issuer orchestration.
// Preflight, the mint and Session outcomes are synthetic. No serving adapters.
import { DurableObject } from "cloudflare:workers";
import { orchestrateToken } from "./token-orchestration.js";
import {
  initializeFence, bindGrant, grantIdentity, reserveAttemptInTransaction,
  commitAttempt, attemptStatus, denyAttempt, quarantineGrant, pendingCleanup,
  releaseAttemptDecision,
} from "./issuer-fence.js";

const identity = {
  issuer: "https://issuer.invalid", projectId: "p", subject: "user",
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
  async replayClosed() {
    const storage = this.ctx.storage;
    let checks = 0, invokes = 0;
    const replay = () => orchestrateToken({ issuer: identity.issuer, request }, {
      preflight: () => ({ ...identity, grantId: "g", ok: true, inactive: true, grantType: "refresh_token" }),
      lookupGrant: id => grantIdentity(storage, id),
      verify: () => { checks++; return "active"; },
      quarantineGrant: grant => quarantineGrant(storage, grant),
      invoke: () => { invokes++; throw Error("unexpected mint"); },
    });
    const replies = await Promise.all(Array.from({length: 7}, replay));
    return { checks, invokes, statuses: replies.map(r => r.status),
      tokenResponses: replies.filter(r => Object.hasOwn(JSON.parse(r.body), "access_token")).length,
      after: this.snapshot() };
  }

  async run(scenario) {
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
    let reuseChecks = 0, lostReplies = 0;
    const call = (inactive, reuseReply = "inactive") => {
      let checks = 0;
      return orchestrateToken({ issuer: identity.issuer, request }, {
        preflight: () => ({ ...identity, grantId: "g", ok: true, inactive, grantType: "refresh_token" }),
        lookupGrant: id => grantIdentity(storage, id),
        async verify() {
          if (inactive) {
            reuseChecks++;
            return reuseReply;
          }
          if (++checks === 1) return "active";
          committed();
          await proceed;
          return scenario === "lost" ? "unavailable" : "active";
        },
        attemptId: () => "a",
        reserve: () => true, // defer the actual reservation to the transaction below
        invoke: (_, fence) => storage.transactionSync(() => {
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
      const reply = ["staggered", "overlap"].includes(scenario) ? "unavailable" : "inactive";
      reuse.push(...await Promise.all(Array.from({length: 7 - reuse.length}, () => call(true, reply))));
    }
    resume();
    const results = [await pending, ...reuse];
    return { before, after: this.snapshot(), ...(queued ? {reuseChecks, lostReplies} : {}), statuses: results.map(r => r.status),
      tokenResponses: results.filter(r => Object.hasOwn(JSON.parse(r.body), "access_token")).length };
  }
}

export default {
  async fetch(request, env) {
    const {scenario, read} = await request.json();
    const stub = env.TEST.getByName(scenario);
    if (read === "replay") return Response.json(await stub.replayClosed());
    return Response.json(read ? await stub.snapshot() : await stub.run(scenario));
  },
};

// Disposable fixture entry only. No handler dispatch or public serving configuration.
import { DurableObject } from "cloudflare:workers";
import original, { AccessReceiptHydraIssuer } from "./access-receipt-hydra-worker.mjs";
import { grantIdentity, quarantineGrant, pendingCleanup } from "./issuer-fence.js";

const issuer = "https://issuer.example/oauth/example";
const tables = ["code", "pkce", "oidc", "access", "refresh"];
const one = (sql, query, ...args) => sql.exec(query, ...args).one().n;

// The issuer alone owns job state. Its independent, one-shot wake source
// holds no grant, credential or routing input from a caller.
export class CleanupWatch extends DurableObject {
  async arm() {
    if (this.ctx.id.name !== issuer) throw Error("unexpected cleanup scope");
    return this.ctx.blockConcurrencyWhile(async () => {
      const storage = this.ctx.storage;
      const due = Date.now() + 8000;
      const current = await storage.getAlarm();
      if (current === null || current > due) await storage.setAlarm(due);
      return storage.getAlarm();
    });
  }

  async alarm(info) {
    if (this.ctx.id.name !== issuer) throw Error("unexpected cleanup scope");
    const at = Date.now();
    const target = this.env.ISSUER.getByName(issuer);
    const backlog = await target.rediscover();
    await this.ctx.storage.put("last", { at, due: info.scheduledTime,
      retry: info.retryCount, finished: Date.now(), backlog });
  }

  async receipt() {
    return { event: await this.ctx.storage.get("last"), next: await this.ctx.storage.getAlarm() };
  }
}

export class AutomaticIssuer extends AccessReceiptHydraIssuer {
  configure(scenario, ids) {
    const { storage } = this.ctx;
    const { sql } = storage;
    storage.transactionSync(() => {
      sql.exec("CREATE TABLE IF NOT EXISTS local_case (scenario TEXT, started INTEGER, trace TEXT)");
      sql.exec("CREATE TABLE IF NOT EXISTS local_target (id TEXT PRIMARY KEY)");
      sql.exec("CREATE TABLE IF NOT EXISTS local_event (data TEXT)");
      for (const table of ["local_case", "local_target", "local_event"]) sql.exec("DELETE FROM " + table);
      sql.exec("INSERT INTO local_case VALUES (?, ?, ?)", scenario, Date.now(), crypto.randomUUID());
      for (const id of ids) {
        if (!grantIdentity(storage, id)) throw Error("expected a live target");
        sql.exec("INSERT INTO local_target VALUES (?)", id);
      }
      sql.exec("CREATE TRIGGER IF NOT EXISTS local_enqueued AFTER INSERT ON mapi_grant_cleanup " +
        "WHEN NEW.grant_id IN (SELECT id FROM local_target) AND NOT EXISTS (SELECT 1 FROM local_event) " +
        "BEGIN UPDATE local_case SET started=CAST(unixepoch('subsec') * 1000 AS INTEGER) " +
        "WHERE (SELECT COUNT(*) FROM mapi_grant_cleanup WHERE grant_id IN (SELECT id FROM local_target))=1; END");
      if (scenario === "rollback") {
        sql.exec("CREATE TRIGGER local_fault BEFORE UPDATE OF done ON mapi_grant_cleanup " +
          "WHEN NEW.done = 1 AND NEW.grant_id IN (SELECT id FROM local_target) " +
          "BEGIN SELECT RAISE(ABORT, 'fixture rollback'); END");
      }
    });
    return this.aggregate();
  }

  aggregate() {
    const { sql } = this.ctx.storage;
    const target = " IN (SELECT id FROM local_target)";
    return {
      pending: one(sql, "SELECT COUNT(*) AS n FROM mapi_grant_cleanup WHERE done=0 AND grant_id" + target),
      done: one(sql, "SELECT COUNT(*) AS n FROM mapi_grant_cleanup WHERE done=1 AND grant_id" + target),
      closed: one(sql, "SELECT COUNT(*) AS n FROM mapi_grant_binding WHERE closed=1 AND grant_id" + target),
      rows: tables.map(name => one(sql, "SELECT COUNT(*) AS n FROM hydra_oauth2_" + name + " WHERE request_id" + target)),
      others: tables.map(name => one(sql, "SELECT COUNT(*) AS n FROM hydra_oauth2_" + name + " WHERE request_id NOT" + target)),
    };
  }

  // Invoked only by the runtime handler's instrumented entry and exit points.
  beginLocal(info) {
    const { sql } = this.ctx.storage;
    const record = sql.exec("SELECT * FROM local_case").one();
    return {
      ...record, at: Date.now(), before: this.aggregate(), retry: info?.retryCount ?? null,
      isRetry: info?.isRetry ?? null, due: info?.scheduledTime ?? null,
      sequence: one(sql, "SELECT COUNT(*) AS n FROM local_event") + 1,
    };
  }

  async endLocal(event, error) {
    const { storage } = this.ctx;
    const { sql } = storage;
    if (error && !String(error).includes("fixture rollback")) throw Error("unexpected issuer alarm fault");
    const after = this.aggregate();
    const lost = event.scenario === "lost-ack" && event.sequence === 1;
    if (error) sql.exec("DROP TRIGGER local_fault");
    // Only the interruption case delays an actual continuation to allow a
    // deterministic stop between batches. Never use it to score native retry.
    const continuation = await storage.getAlarm();
    if (event.scenario === "backlog" && event.sequence === 1 && continuation !== null) {
      await storage.setAlarm(Date.now() + 8000);
    }
    const outcome = error ? "rollback" : lost ? "ack-lost" : "settled";
    sql.exec("INSERT INTO local_event VALUES (?)", JSON.stringify({
      ...event, after, outcome, finished: Date.now(), continuation, next: await storage.getAlarm(),
    }));
    if (error || lost) throw Error("synthetic alarm " + outcome);
  }

  async inspect() {
    const { storage } = this.ctx;
    return { ...this.aggregate(), alarm: await storage.getAlarm(),
      events: storage.sql.exec("SELECT data FROM local_event ORDER BY rowid").toArray().map(r => JSON.parse(r.data)) };
  }

  async rediscover() {
    // A late or duplicate wake is harmless. Preserve an earlier alarm and
    // leave bounded deletion and cursor advancement to the issuer handler.
    const storage = this.ctx.storage;
    const backlog = pendingCleanup(storage, 32).length;
    if (backlog) {
      const current = await storage.getAlarm();
      const due = Date.now() + 1;
      if (current === null || current > due) await storage.setAlarm(due);
    }
    return backlog;
  }

  async closeTargets(scenario, ids, identity) {
    const before = this.configure(scenario, ids);
    if (scenario === "backlog") {
      await this.close(identity);
    } else if (scenario === "missing-wakeup") {
      // Serialize pre-arming with the closure. Even an early wake must wait
      // for this commit. Fail before writing if the independent arm fails.
      return this.ctx.blockConcurrencyWhile(async () => {
        const watch = this.env.CLEANUP_WATCH.getByName(issuer);
        const due = await watch.arm();
        if (!Number.isSafeInteger(due)) throw Error("cleanup watch unavailable");
        if (!quarantineGrant(this.ctx.storage, { grantId: ids[0], clientId: "fixture-client", subject: "alice" })) {
          throw Error("failed to commit closure");
        }
        // Inject loss of the primary scheduler after durable closure.
        return { before, scheduled: await this.ctx.storage.getAlarm(), due };
      });
    } else if (scenario === "unarmed-control") {
      // Crash boundary: the real closure transaction committed before the scheduler ran.
      if (!quarantineGrant(this.ctx.storage, { grantId: ids[0], clientId: "fixture-client", subject: "alice" })) {
        throw Error("failed to commit closure");
      }
    } else {
      const close = () => this.quarantine({ grantId: ids[0], clientId: "fixture-client", subject: "alice" });
      await Promise.all(Array.from({ length: scenario === "concurrent" ? 7 : 1 }, close));
    }
    return { before, scheduled: await this.ctx.storage.getAlarm() };
  }

  // The authorization driver and Session responses are synthetic. The exchange,
  // receipt and the DO binding are real. Never forward a raw exception or token to telemetry.
  async exchangeProbe(request, unavailable) {
    const checks = [];
    this.env.HYDRA_SESSION_AUTHORITY = { verify: async () => {
      const start = Date.now();
      const outcome = unavailable ? "unavailable" : "active";
      checks.push({ outcome, elapsedMs: Date.now() - start });
      return outcome;
    } };
    const start = Date.now();
    const reply = await this.token(issuer, request);
    return { reply, checks, issuerMs: Date.now() - start };
  }

  async collision(id, request) {
    this.configure("collision", [id]);
    let enter, release, calls = 0;
    const entered = new Promise(resolve => { enter = resolve; });
    const held = new Promise(resolve => { release = resolve; });
    this.env.HYDRA_SESSION_AUTHORITY = { verify: async () => {
      if (++calls === 1) return "active";
      if (calls === 2) { enter(); await held; }
      return "active";
    } };
    const pending = this.token(issuer, request);
    let timer;
    try {
      await Promise.race([entered, pending.then(() => { throw Error("missing release barrier"); }),
        new Promise((_, reject) => { timer = setTimeout(() => reject(Error("barrier timeout")), 5000); })]);
      const reuse = await this.token(issuer, request);
      release();
      const late = await pending;
      return { calls, statuses: [late.status, reuse.status],
        disclosed: [late, reuse].some(r => r.status === 200 || /"(access_token|refresh_token|id_token)"/.test(r.body)) };
    } finally { clearTimeout(timer); release(); await pending; }
  }
}

export default { async fetch(req, env) {
  const { op, args } = await req.clone().json();
  // Readiness must never instantiate the recovering DO.
  if (op === "ready") return Response.json(true);
  if (op === "watchReceipt") return Response.json(await env.CLEANUP_WATCH.getByName(issuer).receipt());
  if (op === "duplicateWake") return Response.json(await env.ISSUER.getByName(issuer).rediscover());
  if (op === "exchangeProbe") {
    const [origin, request, unavailable] = args;
    const start = Date.now();
    if (origin !== new URL(issuer).origin) {
      return Response.json({ edgeMs: Date.now() - start, denied: true });
    }
    const result = await env.ISSUER.getByName(issuer).exchangeProbe(request, unavailable);
    return Response.json({ ...result, edgeMs: Date.now() - start, denied: false });
  }
  if (["inspect", "closeTargets", "collision"].includes(op)) {
    const stub = env.ISSUER.getByName(issuer);
    return Response.json(await stub[op](...args));
  }
  return original.fetch(req, env);
} };

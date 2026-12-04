import { DurableObject } from "cloudflare:workers";

const id = v => typeof v === "string" && /^[A-Za-z0-9_-]{1,128}$/.test(v);
const valid = v => v && v.provider === "kratos" && id(v.registration) && id(v.session);

// Experimental private protocol. REGISTRATION_DB is a trusted service whose
// create/lookup operations use the same authoritative store and immutable ID.
// This owner never accepts an observed grant from its RPC caller.
export class RegistrationOwner extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS registration (
      id INTEGER PRIMARY KEY CHECK (id = 1), registration TEXT NOT NULL,
      session TEXT NOT NULL, closed INTEGER NOT NULL DEFAULT 0,
      grant_id TEXT, state TEXT NOT NULL CHECK (state IN ('pending','linked','cleanup_pending','cleaned'))
    )`);
  }

  state() {
    return this.ctx.storage.sql.exec("SELECT registration, session, closed, grant_id, state FROM registration WHERE id = 1").toArray()[0] ?? null;
  }

  async reserve(binding) {
    if (!valid(binding)) throw new Error("invalid registration binding");
    return this.ctx.storage.transaction(async () => {
      const current = this.state();
      if (current && (current.registration !== binding.registration || current.session !== binding.session)) return false;
      if (!current) this.ctx.storage.sql.exec("INSERT INTO registration VALUES (1, ?, ?, 0, NULL, 'pending')", binding.registration, binding.session);
      if (await this.ctx.storage.getAlarm() === null) await this.ctx.storage.setAlarm(Date.now() + 1000);
      return true;
    });
  }

  // The caller supplies no grant; the trusted database resolves the grant from
  // its authenticated authorization-code transaction. A lost response remains
  // pending and the previously armed alarm performs authoritative lookup.
  async submit(binding, code) {
    if (!valid(binding) || typeof code !== "string" || !code || code.length > 4096) throw new Error("invalid registration request");
    const current = this.state();
    if (!current || current.registration !== binding.registration || current.session !== binding.session || current.closed) return false;
    try { await this.env.REGISTRATION_DB.create(binding, code); } catch { return false; }
    await this.reconcile();
    return this.state()?.state === "linked";
  }

  async close() {
    return this.ctx.storage.transaction(async () => {
      const current = this.state();
      if (!current) return false;
      this.ctx.storage.sql.exec("UPDATE registration SET closed = 1, state = CASE WHEN state = 'linked' THEN 'cleanup_pending' ELSE state END WHERE id = 1");
      if (this.state().state !== 'cleaned') await this.ctx.storage.setAlarm(Date.now() + 1000);
      return true;
    });
  }

  async reconcile() {
    const current = this.state();
    if (!current || current.state === "cleaned") return;
    if (current.state === "pending") {
      let observed;
      try { observed = await this.env.REGISTRATION_DB.lookup({ provider: "kratos", registration: current.registration, session: current.session }); }
      catch { return; }
      // Unknown and even a point-in-time absence are not proof a concurrent
      // transaction cannot commit later. Both stay pending and keep retrying.
      if (observed?.status !== "committed" || observed.provider !== "kratos" || observed.registration !== current.registration || observed.session !== current.session || !id(observed.grant)) return;
      this.ctx.storage.transactionSync(() => {
        const now = this.state();
        if (now?.state !== "pending") return;
        this.ctx.storage.sql.exec("UPDATE registration SET grant_id = ?, state = ? WHERE id = 1", observed.grant, now.closed ? "cleanup_pending" : "linked");
      });
    }
    const now = this.state();
    if (now?.state !== "cleanup_pending") return;
    let cleaned = false;
    try { cleaned = await this.env.REGISTRATION_DB.cleanup({ provider: "kratos", registration: now.registration, session: now.session, grant: now.grant_id }) === true; } catch { return; }
    if (cleaned) this.ctx.storage.transactionSync(() => {
      const latest = this.state();
      if (latest?.state === "cleanup_pending" && latest.grant_id === now.grant_id) this.ctx.storage.sql.exec("UPDATE registration SET state = 'cleaned' WHERE id = 1");
    });
  }

  async alarm() {
    await this.reconcile();
    if (this.state()?.state !== "cleaned") await this.ctx.storage.setAlarm(Date.now() + 1000);
  }
}

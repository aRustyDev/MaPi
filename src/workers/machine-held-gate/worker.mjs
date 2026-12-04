import { DurableObject, WorkerEntrypoint } from 'cloudflare:workers';

function scoped(env, project) {
  try {
    const projects = JSON.parse(env.SYNTHETIC_PROJECTS);
    return Array.isArray(projects) && projects.length === 2 &&
      projects.every(p => typeof p === 'string' && p.length > 0 && p.length <= 512) &&
      projects[0] !== projects[1] && projects.includes(project);
  } catch { return false; }
}

// Qualification-only coordinator. Never stores credentials or generations.
export class HoldCoordinator extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS hold (id INTEGER PRIMARY KEY, project TEXT, key_id TEXT, state TEXT, deadline INTEGER, ticket TEXT)`);
  }
  arm(project, keyId) {
    if (!scoped(this.env, project) || typeof keyId !== 'string' || !keyId || keyId.length > 512) throw Error('Invalid fixture scope');
    const sql = this.ctx.storage.sql;
    const row = sql.exec('SELECT state, deadline FROM hold WHERE id = 1').toArray()[0];
    if (row && row.state !== 'done' && row.deadline > Date.now()) throw Error('Hold already active');
    const ticket = crypto.randomUUID();
    sql.exec("INSERT OR REPLACE INTO hold VALUES (1, ?, ?, 'armed', ?, ?)", project, keyId, Date.now() + 20000, ticket);
    return { state: 'armed', receipt: ticket };
  }
  claim(input) {
    const sql = this.ctx.storage.sql;
    const row = sql.exec('SELECT project, key_id, state, deadline, ticket FROM hold WHERE id = 1').toArray()[0];
    if (!row || row.project !== input?.project || row.key_id !== input?.keyId || row.state !== 'armed') return 'pass';
    if (row.deadline <= Date.now()) { sql.exec("UPDATE hold SET state = 'done' WHERE id = 1"); return 'expired'; }
    sql.exec("UPDATE hold SET state = 'held' WHERE id = 1");
    return row.ticket;
  }
  observe(receipt) {
    const row = this.ctx.storage.sql.exec('SELECT state, deadline, ticket FROM hold WHERE id = 1').toArray()[0];
    if (!row || typeof receipt !== 'string' || row.ticket !== receipt || row.deadline <= Date.now()) throw Error('Hold unavailable');
    return { state: row.state };
  }
  release(receipt) {
    const sql = this.ctx.storage.sql;
    const row = sql.exec('SELECT state, deadline, ticket FROM hold WHERE id = 1').toArray()[0];
    if (!row || typeof receipt !== 'string' || row.ticket !== receipt || row.state !== 'held' || row.deadline <= Date.now()) throw Error('Hold unavailable');
    sql.exec("UPDATE hold SET state = 'released' WHERE id = 1");
    return { state: 'released' };
  }
  poll(ticket) {
    const sql = this.ctx.storage.sql;
    const row = sql.exec('SELECT state, deadline, ticket FROM hold WHERE id = 1').toArray()[0];
    if (!row || row.ticket !== ticket) return 'expired';
    if (row.deadline <= Date.now()) { if (row) sql.exec("UPDATE hold SET state = 'done' WHERE id = 1"); return 'expired'; }
    if (row.state === 'released') { sql.exec("UPDATE hold SET state = 'done' WHERE id = 1"); return 'released'; }
    return row.state === 'held' ? 'held' : 'expired';
  }
}

export class HeldTalosMachine extends WorkerEntrypoint {
  async verifyMachine(input) {
    if (!scoped(this.env, input?.project)) return { decision: 'unavailable' };
    try { return await this.env.TALOS_MACHINE.verifyMachine(input); }
    catch { return { decision: 'unavailable' }; }
  }
  async checkMachineGeneration(input) {
    if (!scoped(this.env, input?.project)) return { decision: 'unavailable' };
    try {
      const coordinator = this.env.HOLD.getByName(input.project);
      const claim = await coordinator.claim(input);
      if (claim === 'expired') return { decision: 'unavailable' };
      if (claim !== 'pass') {
        for (let n = 0; n < 200; n++) {
          await new Promise(resolve => setTimeout(resolve, 100));
          const state = await coordinator.poll(claim);
          if (state === 'released') return await this.env.TALOS_MACHINE.checkMachineGeneration(input);
          if (state !== 'held') return { decision: 'unavailable' };
        }
        return { decision: 'unavailable' };
      }
      return await this.env.TALOS_MACHINE.checkMachineGeneration(input);
    } catch { return { decision: 'unavailable' }; }
  }
}

// Only a separately bound trusted control Worker may call these methods.
export class HoldControl extends WorkerEntrypoint {
  arm(project, keyId) {
    if (!scoped(this.env, project)) throw Error('Invalid fixture scope');
    return this.env.HOLD.getByName(project).arm(project, keyId);
  }
  observe(project, receipt) {
    if (!scoped(this.env, project)) throw Error('Invalid fixture scope');
    return this.env.HOLD.getByName(project).observe(receipt);
  }
  release(project, receipt) {
    if (!scoped(this.env, project)) throw Error('Invalid fixture scope');
    return this.env.HOLD.getByName(project).release(receipt);
  }
}

// Named RPC entrypoints are private; a default handler supports direct Worker
// startup without providing an HTTP control surface.
export default { fetch() { return new Response(null, { status: 404 }); } };

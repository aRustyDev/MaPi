import { DurableObject, WorkerEntrypoint } from 'cloudflare:workers';

function scoped(env, project) {
  try { const rows=JSON.parse(env.SYNTHETIC_PROJECTS); return Array.isArray(rows) && rows.length===2 && rows.every(x=>typeof x==='string'&&x.length>0&&x.length<=512) && rows[0]!==rows[1] && rows.includes(project); }
  catch { return false; }
}
const validKind = kind => kind === 'talos' || kind === 'keto';
export class OutageState extends DurableObject {
  #hasTable;

  constructor(ctx, env) {
    super(ctx, env);
    const metadata = ctx.storage.sql.exec("PRAGMA main.table_list('outage')").toArray()[0];
    if (metadata && (metadata.name !== 'outage' || metadata.type !== 'table')) throw Error('Invalid outage storage');
    this.#hasTable = Boolean(metadata);
  }

  arm(kind) {
    if (!validKind(kind)) throw Error('Invalid outage');
    const sql = this.ctx.storage.sql;
    if (!this.#hasTable) {
      sql.exec('CREATE TABLE outage (id INTEGER PRIMARY KEY, kind TEXT NOT NULL, deadline INTEGER NOT NULL, ticket TEXT NOT NULL, hits INTEGER NOT NULL)');
      this.#hasTable = true;
    }
    const now = Date.now();
    const existing = sql.exec('SELECT deadline FROM outage WHERE id=1').toArray()[0];
    if (existing && existing.deadline > now) throw Error('Outage already active');
    const ticket = crypto.randomUUID();
    sql.exec('INSERT OR REPLACE INTO outage VALUES (1,?,?,?,0)', kind, now + 10000, ticket);
    return { receipt: ticket };
  }

  async hit(kind) {
    if (!validKind(kind)) throw Error('Invalid outage');
    if (!this.#hasTable) return false;
    const sql = this.ctx.storage.sql;
    const now = Date.now();
    // workerd invokes its SQLite write callback before stepping an UPDATE,
    // even when it will match no rows. Keep healthy checks on the read path.
    const active = sql.exec('SELECT 1 FROM outage WHERE id=1 AND kind=? AND deadline>?', kind, now).toArray().length;
    if (!active) return false;
    const hit = sql.exec('UPDATE outage SET hits=hits+1 WHERE id=1 AND kind=? AND deadline>?', kind, now).rowsWritten === 1;
    if (hit) await this.ctx.storage.sync();
    return hit;
  }

  observe(ticket) {
    const row = this.#receipt(ticket);
    return { hits: row.hits };
  }

  clear(ticket) {
    this.#receipt(ticket);
    this.ctx.storage.sql.exec('DELETE FROM outage WHERE id=1');
    return { state: 'cleared' };
  }

  #receipt(ticket) {
    if (!this.#hasTable) throw Error('Outage unavailable');
    const row = this.ctx.storage.sql.exec('SELECT ticket,deadline,hits FROM outage WHERE id=1').toArray()[0];
    if (!row || row.ticket !== ticket || row.deadline <= Date.now()) throw Error('Outage unavailable');
    return row;
  }
}

async function check(env,project,kind){if(!scoped(env,project))throw Error('Unavailable');if(await env.OUTAGES.getByName(project).hit(kind))throw Error('Unavailable');}
export class OutageTalos extends WorkerEntrypoint {
  async verifyMachine(input){await check(this.env,input?.project,'talos');return this.env.TALOS_MACHINE.verifyMachine(input);}
  async checkMachineGeneration(input){await check(this.env,input?.project,'talos');return this.env.TALOS_MACHINE.checkMachineGeneration(input);}
}
export class OutagePermission extends WorkerEntrypoint {
  async decide(input){await check(this.env,input?.projectId,'keto');return this.env.KETO_PERMISSION.decide(input);}
}
export class OutageControl extends WorkerEntrypoint {
  arm(project,kind){if(!scoped(this.env,project)||!validKind(kind))throw Error('Invalid scope');return this.env.OUTAGES.getByName(project).arm(kind);}
  observe(project,receipt){if(!scoped(this.env,project)||typeof receipt!=='string')throw Error('Invalid scope');return this.env.OUTAGES.getByName(project).observe(receipt);}
  clear(project,receipt){if(!scoped(this.env,project)||typeof receipt!=='string')throw Error('Invalid scope');return this.env.OUTAGES.getByName(project).clear(receipt);}
}
export default {fetch(){return new Response(null,{status:404});}};

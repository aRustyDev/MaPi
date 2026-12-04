import { DurableObject, WorkerEntrypoint } from 'cloudflare:workers';
import { readBoundedText } from '../../../worker/request-body.js';

const holdMs = 30_000;
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const unavailable = () => new Response(null, { status: 503 });

function scope(env) {
  const project = env.MAPI_ADMIN_RACE_PROJECT;
  const principal = env.MAPI_ADMIN_RACE_PRINCIPAL;
  if (!/^proj_[A-Za-z0-9_-]{1,128}$/.test(project ?? '') ||
      !/^user_[A-Za-z0-9_-]{1,128}$/.test(principal ?? '')) throw Error('Invalid race scope');
  return { project, principal };
}

export class AdminRaceHold extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS race (singleton INTEGER PRIMARY KEY CHECK (singleton = 1), ticket TEXT, phase TEXT, expires INTEGER)");
  }

  arm() {
    const sql = this.ctx.storage.sql;
    const row = sql.exec("SELECT phase, expires FROM race WHERE singleton = 1").toArray()[0];
    if (row && row.phase !== 'done' && row.expires > Date.now()) throw Error('Race already armed');
    const ticket = crypto.randomUUID();
    sql.exec("INSERT OR REPLACE INTO race VALUES (1, ?, 'armed', ?)", ticket, Date.now() + holdMs);
    return { ticket, phase: 'armed' };
  }

  claim() {
    const sql = this.ctx.storage.sql;
    const row = sql.exec("SELECT ticket, expires FROM race WHERE singleton = 1 AND phase = 'armed'").toArray()[0];
    if (!row || row.expires <= Date.now()) return null;
    sql.exec("UPDATE race SET phase = 'held' WHERE singleton = 1");
    return row.ticket;
  }

  state(ticket) {
    const row = this.ctx.storage.sql.exec("SELECT phase, expires FROM race WHERE singleton = 1 AND ticket = ?", ticket).toArray()[0];
    if (!row || row.expires <= Date.now()) return { phase: 'expired' };
    return { phase: row.phase };
  }

  release(ticket) {
    if (this.state(ticket).phase !== 'held') throw Error('Race is not held');
    this.ctx.storage.sql.exec("UPDATE race SET phase = 'released' WHERE singleton = 1");
    return { phase: 'released' };
  }

  consume(ticket) {
    const state = this.state(ticket).phase;
    if (state === 'released') this.ctx.storage.sql.exec("UPDATE race SET phase = 'done' WHERE singleton = 1");
    return { phase: state };
  }
}

export class AdminRaceControl extends WorkerEntrypoint {
  arm() { return this.env.HOLD.getByName(scope(this.env).project).arm(); }
  state(ticket) { return this.env.HOLD.getByName(scope(this.env).project).state(ticket); }
  release(ticket) { return this.env.HOLD.getByName(scope(this.env).project).release(ticket); }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname !== 'keto-evaluator.internal' || url.pathname !== '/check' ||
        url.search || request.method !== 'POST') return new Response(null, { status: 404 });
    try {
      const { project, principal } = scope(env);
      const { binding } = JSON.parse(await readBoundedText(request.clone(), 70 * 1024));
      const response = await env.EVALUATOR.fetch(request);
      if (!response.ok || binding?.project !== project || binding.principal !== principal ||
          binding.action !== 'create' || binding.principalType !== 'user') return response;
      const result = JSON.parse(await readBoundedText(response.clone(), 1024));
      if (result?.allowed !== true || !/^[0-9a-f]{64}$/.test(result.digest)) return response;
      const gate = env.HOLD.getByName(project);
      const ticket = await gate.claim();
      if (!ticket) return response;
      // The original response stays in this invocation. The owner still validates its digest.
      for (let n = 0; n < holdMs / 100; n++) {
        const { phase } = await gate.consume(ticket);
        if (phase === 'released') return response;
        if (phase !== 'held') return unavailable();
        await pause(100);
      }
    } catch { return unavailable(); }
    return unavailable();
  },
};

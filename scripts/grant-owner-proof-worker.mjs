import { DurableObject } from 'cloudflare:workers';
import { assertOwnerFence, initializeOwnerFence, withOwnerFence } from '../worker/owner-fence.js';

const requireThat = (condition, message) => { if (!condition) throw Error(message); };
const row = (sql, query, ...args) => sql.exec(query, ...args).toArray()[0];

// Synthetic owner and graph in one SQLite authority. These test-only methods
// trust the caller; they are not an authentication or production API.
export class GrantOwnerProof extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const sql = ctx.storage.sql;
    sql.exec('CREATE TABLE IF NOT EXISTS policy(singleton INTEGER PRIMARY KEY, version INTEGER NOT NULL)');
    sql.exec('CREATE TABLE IF NOT EXISTS delegation(project TEXT NOT NULL, actor TEXT NOT NULL, active INTEGER NOT NULL, PRIMARY KEY(project, actor))');
    sql.exec('CREATE TABLE IF NOT EXISTS grants(id TEXT PRIMARY KEY, project TEXT NOT NULL, subject TEXT NOT NULL, role TEXT NOT NULL)');
    sql.exec('CREATE TABLE IF NOT EXISTS receipts(op TEXT PRIMARY KEY, project TEXT NOT NULL, generation INTEGER NOT NULL, actor TEXT NOT NULL, payload TEXT NOT NULL, result TEXT NOT NULL)');
    sql.exec('CREATE TABLE IF NOT EXISTS audit(op TEXT PRIMARY KEY, project TEXT NOT NULL, kind TEXT NOT NULL)');
    this.waiters = new Map();
  }
  init() { initializeOwnerFence(this.ctx.storage, route('project-a', 1)); this.ctx.storage.sql.exec('INSERT INTO policy VALUES(1,1)'); }
  guard(project, generation) {
    assertOwnerFence(this.ctx.storage, route(project, generation));
  }
  delegate(project, generation, actor, active) {
    return this.ctx.storage.transactionSync(() => {
      this.guard(project, generation);
      this.ctx.storage.sql.exec('INSERT INTO delegation VALUES(?,?,?) ON CONFLICT(project,actor) DO UPDATE SET active=excluded.active', project, actor, active ? 1 : 0);
    });
  }
  setPolicy(version) { this.ctx.storage.sql.exec('UPDATE policy SET version=? WHERE singleton=1', version); }
  authorized(project, actor) { return row(this.ctx.storage.sql, 'SELECT active FROM delegation WHERE project=? AND actor=?', project, actor)?.active === 1; }
  async pausedMutation(input) {
    // Deliberately pause after admission, before the transaction. A subsequent
    // revoke can commit while this invocation is awaiting its local test gate.
    this.guard(input.project, input.generation);
    requireThat(this.authorized(input.project, input.actor), 'not delegated at admission');
    requireThat(!this.waiters.has(input.op), 'already paused');
    await new Promise(resolve => this.waiters.set(input.op, resolve));
    return this.commit(input);
  }
  isPaused(op) { return this.waiters.has(op); }
  resume(op) { const resolve = this.waiters.get(op); requireThat(resolve, 'not paused'); this.waiters.delete(op); resolve(); }
  commit(input) {
    return withOwnerFence(this.ctx.storage, route(input.project, input.generation), () => {
      const {project, generation, actor, op, grant, subject, role, policyVersion} = input;
      const payload = JSON.stringify([grant, subject, role, policyVersion]);
      this.guard(project, generation);
      const existing = row(this.ctx.storage.sql, 'SELECT * FROM receipts WHERE op=?', op);
      if (existing) {
        requireThat(existing.project === project && existing.generation === generation && existing.actor === actor && existing.payload === payload, 'receipt scope conflict');
        return JSON.parse(existing.result);
      }
      requireThat(row(this.ctx.storage.sql, 'SELECT version FROM policy WHERE singleton=1')?.version === policyVersion, 'policy version changed');
      requireThat(this.authorized(project, actor), 'delegation revoked');
      requireThat(role === 'viewer' && subject && grant && op, 'invalid grant');
      const result = { op, project, generation, actor, grant };
      this.ctx.storage.sql.exec('INSERT INTO grants VALUES(?,?,?,?)', grant, project, subject, role);
      this.ctx.storage.sql.exec("INSERT INTO audit VALUES(?,?,'grant.created')", op, project);
      this.ctx.storage.sql.exec('INSERT INTO receipts VALUES(?,?,?,?,?,?)', op, project, generation, actor, payload, JSON.stringify(result));
      return result;
    });
  }
  inspect(op) {
    const sql = this.ctx.storage.sql;
    return { grant: row(sql, 'SELECT * FROM grants WHERE id=?', `grant-${op}`) ?? null,
      audit: row(sql, 'SELECT count(*) n FROM audit WHERE op=?', op).n,
      receipt: row(sql, 'SELECT * FROM receipts WHERE op=?', op) ?? null };
  }
}

const route = (projectId, generation) => ({projectId, generation, origin: 'https://proof.invalid', objectName: 'owner-a'});
const input = (op, overrides = {}) => ({ policyVersion: 1, project: 'project-a', generation: 1, actor: 'alice', op, grant: `grant-${op}`, subject: 'bob', role: 'viewer', ...overrides });
const reject = async (promise, reason, expected) => {
  try { await promise; } catch (error) {
    if (expected && !String(error).includes(expected)) throw Error(`${reason}: unexpected rejection: ${error}`);
    return;
  }
  throw Error(reason);
};
export default {
  async fetch(request, env) {
    const owner = env.OWNER.getByName('owner-a');
    try {
      if (new URL(request.url).pathname === '/first') {
        await owner.init();
        await owner.delegate('project-a', 1, 'alice', true);
        const paused = owner.pausedMutation(input('race'));
        let admitted = false;
        for (let n = 0; n < 100; n++) {
          if (await owner.isPaused('race')) { admitted = true; break; }
          await new Promise(resolve => setTimeout(resolve, 10));
        }
        requireThat(admitted, 'mutation never admitted');
        await owner.delegate('project-a', 1, 'alice', false);
        await owner.resume('race');
        await reject(paused, 'stale delegation committed', 'delegation revoked');
        const race = await owner.inspect('race');
        requireThat(!race.grant && !race.receipt && race.audit === 0, 'revoked mutation left effects');
        await owner.delegate('project-a', 1, 'alice', true);
        // The first successful RPC result is intentionally dropped by the
        // caller, modeling loss after the authoritative commit.
        await owner.commit(input('replay')); // Simulate the successful response being lost.
        const retry = await owner.commit(input('replay'));
        const retryAgain = await owner.commit(input('replay'));
        requireThat(JSON.stringify(retryAgain) === JSON.stringify(retry), 'receipt changed');
        await reject(owner.commit(input('replay', {actor: 'mallory'})), 'foreign actor replayed receipt');
        await reject(owner.commit(input('replay', {project: 'project-b'})), 'foreign project replayed receipt');
        await reject(owner.commit(input('replay', {generation: 2})), 'stale generation replayed receipt');
        await reject(owner.commit(input('replay', {subject: 'eve'})), 'changed payload replayed receipt');
        await reject(owner.commit(input('replay', {policyVersion: 2})), 'changed policy replayed receipt');
        await reject(owner.commit(input('wrong-policy', {policyVersion: 2})), 'stale policy admitted a new grant');
        await reject(owner.commit(input('foreign', {actor: 'mallory'})), 'foreign actor created grant');
        const foreign = await owner.inspect('foreign');
        requireThat(!foreign.grant && !foreign.receipt && foreign.audit === 0, 'foreign actor left effects');
        await owner.setPolicy(2);
        await reject(owner.commit(input('old-policy')), 'old policy admitted a new grant');
        const oldPolicy = await owner.inspect('old-policy');
        requireThat(!oldPolicy.grant && !oldPolicy.receipt && oldPolicy.audit === 0, 'old policy left effects');
        const state = await owner.inspect('replay');
        requireThat(state.grant && state.audit === 1 && state.receipt, 'replay duplicated or lost effects');
        return Response.json({ok: true, receipt: retry});
      }
      if (new URL(request.url).pathname === '/restart') {
        const state = await owner.inspect('replay');
        const receipt = await owner.commit(input('replay'));
        const race = await owner.inspect('race');
        requireThat(state.grant && state.audit === 1 && state.receipt && receipt.op === 'replay', 'restart lost commit');
        requireThat(!race.grant && !race.receipt && race.audit === 0, 'restart resurrected denied mutation');
        return Response.json({ok: true, receipt});
      }
      return Response.json({ error: 'unknown phase' }, {status: 404});
    } catch (e) { return Response.json({error: String(e)}, {status: 500}); }
  },
};

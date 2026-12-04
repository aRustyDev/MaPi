// Synthetic fixture: this private service does not implement product authentication.
import { KetoGraph } from '../worker.js';
import wasm from '../../../../.mapi/keto-sqlite-do/reactor.wasm';
import { instantiateReactor } from '../wasi.js';
import { tupleReader } from '../tuple-reader.js';
import { initializeOwnerFence, withOwnerFence } from '../../../../worker/owner-fence.js';
import { createPermissionAdapter } from '../../../../worker/permission-adapter.js';

const policy = `import { Namespace, SubjectSet, Context } from "@ory/keto-namespace-types"
class User implements Namespace {}
class Team implements Namespace { related: { members: User[] } }
class Project implements Namespace {
 related: { admins: SubjectSet<Team, "members">[] }
 permits = { admin: (ctx: Context): boolean => this.related.admins.includes(ctx.subject) }
}`;
const encoder = new TextEncoder();
const must = (value, message) => { if (!value) throw Error(message); };
const one = (sql, query, ...args) => sql.exec(query, ...args).toArray()[0];
const route = run => ({projectId: `fixture-${run}`, origin: 'https://fixture.invalid', objectName: `v2-${run}`, generation: 1});
const user = {namespace: 'User', object: 'synthetic-alice'};
const tuple = (namespace, object, relation, subject_set) => ({namespace, object, relation, subject_set});
const member = tuple('Team', 'synthetic-admins', 'members', user);
const delegation = tuple('Project', 'synthetic-project', 'admins', {namespace: 'Team', object: 'synthetic-admins', relation: 'members'});
const check = tuple('Project', 'synthetic-project', 'admin', user);

export class PrivateAdminFixture extends KetoGraph {
  constructor(ctx, env) {
    super(ctx, env);
    const sql = ctx.storage.sql;
    this.heldGate = null;
    sql.exec('CREATE TABLE IF NOT EXISTS fixture_revision (singleton INTEGER PRIMARY KEY, version INTEGER NOT NULL)');
    sql.exec('INSERT OR IGNORE INTO fixture_revision VALUES (1,0)');
    sql.exec('CREATE TABLE IF NOT EXISTS fixture_grants (id TEXT PRIMARY KEY, subject TEXT NOT NULL)');
    sql.exec('CREATE TABLE IF NOT EXISTS fixture_audit (op TEXT PRIMARY KEY, action TEXT NOT NULL, grant_id TEXT NOT NULL)');
    sql.exec('CREATE TABLE IF NOT EXISTS fixture_held_proof (singleton INTEGER PRIMARY KEY)');
    sql.exec('CREATE TABLE IF NOT EXISTS fixture_receipts (op TEXT PRIMARY KEY, scope TEXT NOT NULL, result TEXT NOT NULL)');
  }
  decide() {
    let reader;
    const reactor = instantiateReactor(wasm, memory => { reader = tupleReader(this.ctx.storage.sql, memory); return {read_tuples: reader.read}; });
    const data = encoder.encode(JSON.stringify({policy, check})), pointer = reactor.keto_alloc(data.length);
    new Uint8Array(reactor.memory.buffer, pointer, data.length).set(data);
    const result = reactor.keto_check();
    must(!reader.failed() && result <= 1, 'evaluator failed');
    return result === 1;
  }
  change(t, add) {
    const key = JSON.stringify(t);
    if (add) this.ctx.storage.sql.exec('INSERT OR IGNORE INTO tuples VALUES (?,?)', key, key);
    else this.ctx.storage.sql.exec('DELETE FROM tuples WHERE key=?', key);
    this.ctx.storage.sql.exec('UPDATE fixture_revision SET version=version+1 WHERE singleton=1');
  }
  write(run, op, action = 'create', grant = op, subject = 'synthetic-bob') {
    return withOwnerFence(this.ctx.storage, route(run), () => {
      const sql = this.ctx.storage.sql, scope = JSON.stringify([run, 1, 'synthetic-alice', action, grant, subject, 'viewer']);
      const old = one(sql, 'SELECT * FROM fixture_receipts WHERE op=?', op);
      if (old) { must(old.scope === scope, 'receipt scope conflict'); return JSON.parse(old.result); }
      must(this.decide(), 'synthetic admin denied');
      if (action === 'create') sql.exec('INSERT INTO fixture_grants VALUES (?,?)', grant, subject);
      else if (action === 'delete') {
        sql.exec('DELETE FROM fixture_grants WHERE id=? AND subject=?', grant, subject);
        must(one(sql, 'SELECT changes() n').n === 1, 'grant missing');
      } else throw Error('invalid grant action');
      sql.exec('INSERT INTO fixture_audit VALUES (?,?,?)', op, action, grant);
      sql.exec('UPDATE fixture_revision SET version=version+1 WHERE singleton=1');
      const receipt = {project: `fixture-${run}`, actor: 'synthetic-alice', op, action, grant, subject};
      sql.exec('INSERT INTO fixture_receipts VALUES (?,?,?)', op, scope, JSON.stringify(receipt));
      return receipt;
    });
  }
  prepareHeld(run) {
    return withOwnerFence(this.ctx.storage, route(run), () => {
      this.change(member, true);
      must(this.decide(), 'held mutation admission denied');
    });
  }
  async heldMutation(run, op) {
    must(['held-create', 'aborted-create'].includes(op), 'invalid held operation');
    withOwnerFence(this.ctx.storage, route(run), () => must(this.decide(), 'held mutation admission denied'));
    must(!this.heldGate, 'held mutation already pending');
    let timer;
    const disposition = await new Promise(resolve => {
      this.heldGate = resolve;
      timer = setTimeout(() => resolve('abort'), 10000);
    });
    clearTimeout(timer);
    this.heldGate = null;
    must(disposition === 'proceed', 'held mutation aborted');
    return this.write(run, op, 'create', op === 'held-create' ? 'held-grant' : 'aborted-grant', 'synthetic-eve');
  }
  isHeld() { return !!this.heldGate; }
  async revokeHeld(run) {
    withOwnerFence(this.ctx.storage, route(run), () => this.change(member, false));
    // The acknowledgment is emitted only after the revoke is durable.
    await this.ctx.storage.sync();
    return 'revoked';
  }
  releaseHeld(disposition) {
    must(['abort', 'proceed'].includes(disposition), 'invalid gate disposition');
    if (!this.heldGate) return false;
    this.heldGate(disposition);
    return true;
  }
  async recordHeld(run) {
    withOwnerFence(this.ctx.storage, route(run), () => {
      const sql = this.ctx.storage.sql;
      must(!this.decide() && !one(sql, "SELECT id FROM fixture_grants WHERE id IN ('held-grant','aborted-grant')") && !one(sql, "SELECT op FROM fixture_audit WHERE op IN ('held-create','aborted-create')") && !one(sql, "SELECT op FROM fixture_receipts WHERE op IN ('held-create','aborted-create')"), 'held mutation left effects');
      sql.exec('INSERT INTO fixture_held_proof VALUES (1)');
    });
    await this.ctx.storage.sync();
  }
  heldEffects(run) {
    return withOwnerFence(this.ctx.storage, route(run), () => {
      const sql = this.ctx.storage.sql;
      return {completed: !!one(sql, 'SELECT singleton FROM fixture_held_proof WHERE singleton=1'), allowed: this.decide(), grant: !!one(sql, "SELECT id FROM fixture_grants WHERE id IN ('held-grant','aborted-grant')"),
        audit: !!one(sql, "SELECT op FROM fixture_audit WHERE op IN ('held-create','aborted-create')"),
        receipt: !!one(sql, "SELECT op FROM fixture_receipts WHERE op IN ('held-create','aborted-create')")};
    });
  }
  async exercise(run, phase) {
    const tx = fn => withOwnerFence(this.ctx.storage, route(run), fn), sql = this.ctx.storage.sql;
    const measurements = [];
    const timed = (label, fn) => { const start = performance.now(); const result = fn(); measurements.push({label, elapsedMs: +(performance.now() - start).toFixed(2)}); return result; };
    const caller = {tenantId: 'tenant-a', projectId: `fixture-${run}`, principalId: 'synthetic-alice'};
    const adapter = createPermissionAdapter({actions: ['admin'], decide: async () => tx(() => this.decide()) ? 'allow' : 'deny'});
    const target = {tenantId: caller.tenantId, projectId: caller.projectId, resourceType: 'project', resourceId: 'synthetic-project', action: 'admin'};
    const list = async (t, after = '', revision = null, prefix = '') => {
      if (await adapter(caller, t) !== 'allow') return {decision:'deny'};
      return tx(() => {
        const current = one(sql, 'SELECT version FROM fixture_revision WHERE singleton=1').version;
        must(revision === null || revision === current, 'stale list revision');
        const rows = sql.exec('SELECT id FROM fixture_grants WHERE id > ? AND substr(id,1,?) = ? ORDER BY id LIMIT 2', after, prefix.length, prefix).toArray();
        return {decision:'allow', items:rows.map(row => row.id), revision:current};
      });
    };
    if (phase === 'initial') {
      initializeOwnerFence(this.ctx.storage, route(run));
      must(await adapter(caller, target) === 'deny', 'initial deny failed');
      must((await list(target)).decision === 'deny', 'unauthorized list allowed');
      tx(() => { this.change(delegation, true); this.change(member, true); });
      must(await adapter(caller, target) === 'allow', 'nested allow failed');
      const empty = await list(target);
      must(empty.decision === 'allow' && empty.items.length === 0, 'authorized empty list failed');
      must(await adapter(caller, {...target, tenantId: 'tenant-b'}) === 'deny', 'foreign tenant allowed');
      must(await adapter(caller, {...target, projectId: 'foreign'}) === 'deny', 'foreign project allowed');
      const receipt = timed('grant commit', () => this.write(run, 'grant-1'));
      must(JSON.stringify(receipt) === JSON.stringify(this.write(run, 'grant-1')), 'receipt changed');
      this.write(run, 'grant-2', 'create', 'grant-2', 'synthetic-carol');
      this.write(run, 'grant-3', 'create', 'grant-3', 'synthetic-dave');
      const first = await list(target), second = await list(target, first.items.at(-1), first.revision);
      must(first.items.join(',') === 'grant-1,grant-2' && second.items.join(',') === 'grant-3' && first.revision === second.revision, 'pagination failed');
      tx(() => this.change(member, false));
      must(!timed('first fresh deny after revoke', () => tx(() => this.decide())), 'revocation failed');
      let denied = false;
      try { this.write(run, 'delete-1', 'delete', 'grant-1'); } catch (error) { denied = String(error).includes('synthetic admin denied'); }
      must(denied && one(sql, "SELECT count(*) n FROM fixture_grants WHERE id='grant-1'").n === 1 && !one(sql, "SELECT op FROM fixture_audit WHERE op='delete-1'") && !one(sql, "SELECT op FROM fixture_receipts WHERE op='delete-1'"), 'revoked delete left effects');
      tx(() => this.change(member, true));
      const beforeDelete = await list(target);
      must(beforeDelete.items.join(',') === 'grant-1,grant-2', 'pre-delete listing failed');
      const deleted = timed('authorized target deletion', () => this.write(run, 'delete-1', 'delete', 'grant-1'));
      must(JSON.stringify(deleted) === JSON.stringify(this.write(run, 'delete-1', 'delete', 'grant-1')), 'delete receipt changed');
      let conflict = false;
      try { this.write(run, 'delete-1', 'create', 'grant-1'); } catch (error) { conflict = String(error).includes('receipt scope conflict'); }
      must(conflict, 'receipt accepted a different action');
      let stale = false;
      try { await list(target, beforeDelete.items.at(-1), beforeDelete.revision); } catch (error) { stale = String(error).includes('stale list revision'); }
      must(stale, 'delete did not invalidate pagination');
      const afterDelete = await list(target);
      must(afterDelete.items.join(',') === 'grant-2,grant-3', 'fresh list retained deleted grant');
      tx(() => this.change(member, false));
      must(!tx(() => this.decide()), 'final delegation revoke failed');
    } else must(!timed('deny after redeploy', () => tx(() => this.decide())), 'denial did not survive');
    const receipt = this.write(run, 'grant-1');
    const deleteReceipt = this.write(run, 'delete-1', 'delete', 'grant-1');
    must(one(sql, 'SELECT count(*) n FROM fixture_grants').n === 2 && !one(sql, "SELECT id FROM fixture_grants WHERE id='grant-1'") && one(sql, 'SELECT count(*) n FROM fixture_audit').n === 4 && one(sql, 'SELECT count(*) n FROM fixture_receipts').n === 4 && one(sql, "SELECT count(*) n FROM fixture_audit WHERE action='create'").n === 3 && one(sql, "SELECT count(*) n FROM fixture_audit WHERE action='delete' AND grant_id='grant-1'").n === 1, 'unexpected grant, audit, or receipt count');
    await this.ctx.storage.sync();
    return {ok: true, run, phase, receipt, deleteReceipt, measurements};
  }
}
export default { async fetch(request, env) {
  if (request.method !== 'POST') return new Response(null, {status: 405});
  let input; try { input = await request.json(); } catch { return new Response(null, {status: 400}); }
  if (!/^[a-f0-9-]{36}$/.test(input.run) || !['initial','redeploy'].includes(input.phase)) return new Response(null, {status: 400});
  try {
    const stub = env.FIXTURE.getByName(`v2-${input.run}`);
    const result = await stub.exercise(input.run, input.phase);
    if (input.phase === 'initial') {
      await stub.prepareHeld(input.run);
      // Abort on any polling, revoke or acknowledgment failure. The gate has
      // its own deadline, so even a failed release cannot strand the RPC.
      async function race(op, simulateFailure) {
        const held = stub.heldMutation(input.run, op).then(value => ({value}), error => ({error:String(error)}));
        let disposition = 'abort', failure, outcome;
        try {
          let ready = false;
          for (let i = 0; i < 100; i++) {
            if (await stub.isHeld()) { ready = true; break; }
            await new Promise(resolve => setTimeout(resolve, 10));
          }
          must(ready, 'held mutation not admitted');
          if (simulateFailure) throw Error('simulated revoke failure');
          must(await stub.revokeHeld(input.run) === 'revoked', 'revoke not acknowledged');
          disposition = 'proceed';
        } catch (error) { failure = error; }
        finally {
          try { await stub.releaseHeld(disposition); } catch (error) { failure ||= error; }
          outcome = await held;
        }
        if (simulateFailure) {
          must(String(failure).includes('simulated revoke failure') && outcome.error?.includes('held mutation aborted'), 'failure did not abort held mutation');
        } else {
          if (failure) throw failure;
          must(outcome.error?.includes('synthetic admin denied'), `unexpected held result: ${JSON.stringify(outcome)}`);
        }
      }
      await race('aborted-create', true);
      await race('held-create', false);
      await stub.recordHeld(input.run);
      result.heldRace = await stub.heldEffects(input.run);
      must(result.heldRace.completed && !result.heldRace.allowed && !result.heldRace.grant && !result.heldRace.audit && !result.heldRace.receipt, 'held mutation left effects');
    } else {
      result.heldRace = await stub.heldEffects(input.run);
      must(result.heldRace.completed && !result.heldRace.allowed && !result.heldRace.grant && !result.heldRace.audit && !result.heldRace.receipt, 'held proof missing or effects appeared after restart');
    }
    return Response.json(result);
  } catch (error) { return Response.json({ok:false, error:String(error)}, {status:500}); }
} };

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
const route = run => ({projectId: `fixture-${run}`, origin: 'https://fixture.invalid', objectName: run, generation: 1});
const user = {namespace: 'User', object: 'synthetic-alice'};
const tuple = (namespace, object, relation, subject_set) => ({namespace, object, relation, subject_set});
const member = tuple('Team', 'synthetic-admins', 'members', user);
const delegation = tuple('Project', 'synthetic-project', 'admins', {namespace: 'Team', object: 'synthetic-admins', relation: 'members'});
const check = tuple('Project', 'synthetic-project', 'admin', user);

export class PrivateAdminFixture extends KetoGraph {
  constructor(ctx, env) {
    super(ctx, env);
    const sql = ctx.storage.sql;
    sql.exec('CREATE TABLE IF NOT EXISTS fixture_revision (singleton INTEGER PRIMARY KEY, version INTEGER NOT NULL)');
    sql.exec('INSERT OR IGNORE INTO fixture_revision VALUES (1,0)');
    sql.exec('CREATE TABLE IF NOT EXISTS fixture_resources (id TEXT PRIMARY KEY)');
    sql.exec('CREATE TABLE IF NOT EXISTS fixture_grants (id TEXT PRIMARY KEY, subject TEXT NOT NULL)');
    sql.exec('CREATE TABLE IF NOT EXISTS fixture_audit (op TEXT PRIMARY KEY)');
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
  write(run, op) {
    return withOwnerFence(this.ctx.storage, route(run), () => {
      const sql = this.ctx.storage.sql, scope = JSON.stringify([run, 1, 'synthetic-alice', 'synthetic-bob', 'viewer']);
      const old = one(sql, 'SELECT * FROM fixture_receipts WHERE op=?', op);
      if (old) { must(old.scope === scope, 'receipt scope conflict'); return JSON.parse(old.result); }
      must(this.decide(), 'synthetic admin denied');
      sql.exec('INSERT INTO fixture_grants VALUES (?,?)', op, 'synthetic-bob');
      sql.exec('INSERT INTO fixture_audit VALUES (?)', op);
      sql.exec('UPDATE fixture_revision SET version=version+1 WHERE singleton=1');
      const receipt = {project: `fixture-${run}`, actor: 'synthetic-alice', op};
      sql.exec('INSERT INTO fixture_receipts VALUES (?,?,?)', op, scope, JSON.stringify(receipt));
      return receipt;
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
        const rows = sql.exec('SELECT id FROM fixture_resources WHERE id > ? AND substr(id,1,?) = ? ORDER BY id LIMIT 2', after, prefix.length, prefix).toArray();
        return {decision:'allow', items:rows.map(row => row.id), revision:current};
      });
    };
    if (phase === 'initial') {
      initializeOwnerFence(this.ctx.storage, route(run));
      must(await adapter(caller, target) === 'deny', 'initial deny failed');
      must((await list(target)).decision === 'deny', 'unauthorized list allowed');
      tx(() => { this.change(delegation, true); this.change(member, true); });
      must(await adapter(caller, target) === 'allow', 'nested allow failed');
      tx(() => { for (const id of ['a','b','c']) sql.exec('INSERT INTO fixture_resources VALUES (?)', id); });
      const empty = await list(target, '', null, 'missing');
      must(empty.decision === 'allow' && empty.items.length === 0, 'authorized empty list failed');
      const first = await list(target), second = await list(target, first.items.at(-1), first.revision);
      must(first.items.join(',') === 'a,b' && second.items.join(',') === 'c' && first.revision === second.revision, 'pagination failed');
      must(await adapter(caller, {...target, tenantId: 'tenant-b'}) === 'deny', 'foreign tenant allowed');
      must(await adapter(caller, {...target, projectId: 'foreign'}) === 'deny', 'foreign project allowed');
      const receipt = timed('grant commit', () => this.write(run, 'grant-1'));
      must(JSON.stringify(receipt) === JSON.stringify(this.write(run, 'grant-1')), 'receipt changed');
      let stale = false;
      try { await list(target, first.items.at(-1), first.revision); } catch (error) { stale = String(error).includes('stale list revision'); }
      must(stale, 'stale pagination accepted');
      tx(() => this.change(member, false));
      must(!timed('first fresh deny after revoke', () => tx(() => this.decide())), 'revocation failed');
      let denied = false;
      try { this.write(run, 'denied'); } catch (error) { denied = String(error).includes('synthetic admin denied'); }
      must(denied, 'revoked mutation not denied');
    } else must(!timed('deny after redeploy', () => tx(() => this.decide())), 'denial did not survive');
    const receipt = this.write(run, 'grant-1');
    must(one(sql, 'SELECT count(*) n FROM fixture_grants').n === 1 && one(sql, 'SELECT count(*) n FROM fixture_audit').n === 1, 'unexpected grant or audit count');
    await this.ctx.storage.sync();
    return {ok: true, run, phase, receipt, measurements};
  }
}
export default { async fetch(request, env) {
  if (request.method !== 'POST') return new Response(null, {status: 405});
  let input; try { input = await request.json(); } catch { return new Response(null, {status: 400}); }
  if (!/^[a-f0-9-]{36}$/.test(input.run) || !['initial','redeploy'].includes(input.phase)) return new Response(null, {status: 400});
  try { return Response.json(await env.FIXTURE.getByName(input.run).exercise(input.run, input.phase)); }
  catch (error) { return Response.json({ok:false, error:String(error)}, {status:500}); }
} };

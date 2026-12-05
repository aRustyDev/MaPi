import { DurableObject } from 'cloudflare:workers';
import { ProjectRegistry, machineRegistrySchemaQuery, machineRegistryTables } from '../worker/registry.js';
const origin = 'https://machine.example';
const objectId = 'a'.repeat(64);
const configured = { MAPI_RECOVERY_TARGET_OBJECT: objectId, MAPI_RECOVERY_OBJECT_EPOCHS: JSON.stringify({ [objectId]: 'era-one' }) };
const check = (value, message) => { if (!value) throw Error(message); };
export class RegistryMachineReadTest extends DurableObject {
  snapshot() {
    const sql = this.ctx.storage.sql;
    return JSON.stringify({ schema: sql.exec("SELECT type,name,sql FROM sqlite_schema ORDER BY type,name").toArray(), changes: sql.exec('SELECT total_changes() AS n').one().n });
  }
  fresh() {
    const before = this.snapshot();
    check(new ProjectRegistry(this.ctx, this.env).resolveMachine(origin) === null, 'fresh route must be absent');
    check(this.snapshot() === before, 'fresh machine read changed schema or rows');
    let rejected = false;
    try { new ProjectRegistry(this.ctx, { ...this.env, ...configured }).resolveMachine(origin); } catch { rejected = true; }
    check(rejected && this.snapshot() === before, 'fresh configured epoch did not fail closed without writes');
    return { ok: true };
  }
  partial() {
    const sql = this.ctx.storage.sql;
    sql.exec('CREATE TABLE IF NOT EXISTS mapi_partial (id INTEGER)');
    const before = this.snapshot();
    let rejected = false;
    try { new ProjectRegistry(this.ctx, this.env).resolveMachine(origin); } catch { rejected = true; }
    check(rejected && this.snapshot() === before, 'partial schema must reject without writes');
    return { ok: true };
  }
  metadataCost() {
    const sql = this.ctx.storage.sql;
    new ProjectRegistry(this.ctx, this.env).resolve(origin);
    const measure = () => {
      const full = sql.exec("SELECT name FROM sqlite_schema WHERE type = 'table'");
      full.toArray();
      const targeted = sql.exec(machineRegistrySchemaQuery, ...machineRegistryTables);
      targeted.toArray();
      check(targeted.rowsRead < full.rowsRead, 'targeted metadata lookup did not reduce rows read');
      return { full: full.rowsRead, targeted: targeted.rowsRead };
    };
    const normal = measure();
    for (let i = 0; i < 50; i++) sql.exec(`CREATE TABLE IF NOT EXISTS extra_${i} (id INTEGER)`);
    const bloated = measure();
    const before = this.snapshot();
    check(new ProjectRegistry(this.ctx, this.env).resolveMachine(origin) === null && this.snapshot() === before, 'targeted read changed registry');
    return { ok: true, normal, bloated };
  }
  legacy() {
    const sql = this.ctx.storage.sql;
    sql.exec("CREATE TABLE IF NOT EXISTS project_routes (origin TEXT PRIMARY KEY, object_name TEXT NOT NULL UNIQUE, project_id TEXT UNIQUE, state TEXT NOT NULL)");
    sql.exec("INSERT OR IGNORE INTO project_routes VALUES (?, 'owner', 'proj_a', 'active')", origin);
    const before = this.snapshot();
    let rejected = false;
    try { new ProjectRegistry(this.ctx, this.env).resolveMachine(origin); } catch { rejected = true; }
    check(rejected && this.snapshot() === before, 'legacy read must reject without migration');
    const ordinary = new ProjectRegistry(this.ctx, this.env).resolve(origin);
    check(ordinary?.state === 'active' && ordinary.generation === 1, 'ordinary migration failed');
    const migrated = this.snapshot();
    const cold = new ProjectRegistry(this.ctx, this.env).resolveMachine(origin);
    check(cold?.state === 'active' && cold.generation === 1 && this.snapshot() === migrated, 'cold active read changed state');
    return { ok: true };
  }
  guarded() {
    const sql = this.ctx.storage.sql;
    const ordinary = new ProjectRegistry(this.ctx, this.env);
    ordinary.reserve(origin, 'owner');
    sql.exec("UPDATE project_routes SET project_id='proj_a', state='active' WHERE origin=?", origin);
    sql.exec("INSERT OR REPLACE INTO mapi_route_moves (project_id,source_object,destination_object,generation,move_id,phase) VALUES ('proj_a','owner','other',1,'move','moving')");
    const moving = this.snapshot();
    check(new ProjectRegistry(this.ctx, this.env).resolveMachine(origin)?.state === 'moving', 'relocation gate bypassed');
    check(this.snapshot() === moving, 'relocation gate read changed state');
    sql.exec("DELETE FROM mapi_route_moves WHERE project_id='proj_a'");
    sql.exec("INSERT OR IGNORE INTO mapi_project_recoveries (project_id,recovery_id,origin,object_name,object_id,generation,epoch,phase,clock_highwater,clock_kind) VALUES ('proj_a','recovery',?,'owner',?,1,'era-one','anchored','7','revision')", origin, objectId);
    let before = this.snapshot();
    check(new ProjectRegistry(this.ctx, this.env).resolveMachine(origin)?.state === 'recovering', 'recovery gate bypassed');
    check(this.snapshot() === before, 'recovery gate read changed state');
    let rejected = false;
    try { new ProjectRegistry(this.ctx, { ...this.env, ...configured }).resolveMachine(origin); } catch { rejected = true; }
    check(rejected && this.snapshot() === before, 'unrecorded deployed epoch accepted or written');
    new ProjectRegistry(this.ctx, { ...this.env, ...configured }).resolve(origin);
    before = this.snapshot();
    check(new ProjectRegistry(this.ctx, { ...this.env, ...configured }).resolveMachine(origin)?.state === 'recovering', 'anchored recovery gate bypassed');
    check(this.snapshot() === before, 'anchored epoch read changed state');
    rejected = false;
    try { new ProjectRegistry(this.ctx, this.env).resolveMachine(origin); } catch { rejected = true; }
    check(rejected && this.snapshot() === before, 'omitted deployed epoch accepted or written');
    return { ok: true };
  }
  coldActive() {
    const before = this.snapshot();
    const route = new ProjectRegistry(this.ctx, this.env).resolveMachine(origin);
    check(route?.state === 'active' && route.generation === 1 && this.snapshot() === before, 'persisted cold route changed');
    return { ok: true };
  }
  coldGuarded() {
    const before = this.snapshot();
    check(new ProjectRegistry(this.ctx, { ...this.env, ...configured }).resolveMachine(origin)?.state === 'recovering', 'persisted recovery gate bypassed');
    let rejected = false;
    try { new ProjectRegistry(this.ctx, this.env).resolveMachine(origin); } catch { rejected = true; }
    check(rejected && this.snapshot() === before, 'persisted epoch guard changed state');
    return { ok: true };
  }
  async diagnostic() {
    const events = [], original = console.warn, originalNow = Date.now;
    console.warn = value => events.push(JSON.parse(value));
    try {
      const disabled = new ProjectRegistry(this.ctx, { ...this.env, MAPI_MACHINE_EVIDENCE: '1' });
      disabled.resolveMachine(origin);
      check(events.length === 0, 'disabled diagnostics emitted');
      const env = { ...this.env, MAPI_MACHINE_EVIDENCE: '1', MAPI_MACHINE_DIAGNOSTICS: '1' };
      Date.now = () => 1700000000000;
      const first = new ProjectRegistry(this.ctx, env);
      Date.now = () => 1700000000100;
      const second = new ProjectRegistry(this.ctx, env);
      Date.now = () => 1700000000200;
      first.resolveMachine(origin); first.resolveMachine(origin);
      second.resolveMachine(origin);
      const a = await first.machineEvidence(), b = await second.machineEvidence();
      check(a.bootId !== b.bootId, 'instances did not have distinct boot evidence');
      check(events.length === 2, 'generation event was missing or repeated');
      check(events.every(event => Object.keys(event).sort().join(',') === 'event,timestamp' && event.event === 'mapi.machine.registry_generation_initialized' && Number.isSafeInteger(event.timestamp) && [1700000000000, 1700000000100].includes(event.timestamp)), 'invalid diagnostic event');
      check(events[0].timestamp === 1700000000000 && events[1].timestamp === 1700000000100, 'event did not retain construction time');
      check(!JSON.stringify(events).includes(a.bootId) && !JSON.stringify(events).includes(b.bootId) && !JSON.stringify(events).includes(origin), 'diagnostic exposed identifiers');
      return { ok: true };
    } finally { console.warn = original; Date.now = originalNow; }
  }
  evict() { this.ctx.abort('cold restart'); }
}
export default {
  async fetch(request, env) {
    const [action, name] = new URL(request.url).pathname.slice(1).split('/');
    const obj = env.TEST.getByName(name);
    try {
      if (action === 'evict') { try { await obj.evict(); } catch {} return new Response(null, { status: 204 }); }
      return Response.json(await obj[action]());
    } catch (error) { return Response.json({ error: String(error) }, { status: 500 }); }
  }
};

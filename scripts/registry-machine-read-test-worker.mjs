import { DurableObject } from 'cloudflare:workers';
import { ProjectRegistry } from '../worker/registry.js';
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

import { DurableObject } from 'cloudflare:workers';

// Private binding: no provisioning RPC is exposed by this class. An authorized
// control plane must establish these rows before the prototype can admit a route.
export class PrototypeScopeBindings extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.transactionSync(() => {
      ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS scope_organizations (
        org_id TEXT PRIMARY KEY, database_id TEXT NOT NULL UNIQUE,
        schema_id TEXT NOT NULL, schema_version INTEGER NOT NULL CHECK(schema_version > 0)
      )`);
      ctx.storage.sql.exec(`CREATE TABLE IF NOT EXISTS scope_projects (
        project_id TEXT PRIMARY KEY, org_id TEXT NOT NULL REFERENCES scope_organizations(org_id),
        origin TEXT NOT NULL UNIQUE, object_name TEXT NOT NULL UNIQUE,
        generation INTEGER NOT NULL CHECK(generation > 0)
      )`);
    });
  }
  lookup(projectId) {
    return this.ctx.storage.sql.exec(`SELECT p.project_id, p.org_id, p.origin, p.object_name, p.generation,
      o.database_id, o.schema_id, o.schema_version FROM scope_projects p
      JOIN scope_organizations o ON o.org_id = p.org_id WHERE p.project_id = ?`, projectId).toArray()[0] ?? null;
  }
}

export class ScopeUnavailable extends Error {
  constructor() { super('scope_unavailable'); this.name = 'ScopeUnavailable'; }
}

function validRoute(route, origin) {
  return route && route.state === 'active' && route.origin === origin &&
    typeof route.project_id === 'string' && route.project_id.length > 0 &&
    typeof route.object_name === 'string' && route.object_name.length > 0 &&
    Number.isSafeInteger(route.generation) && route.generation > 0;
}

// request must be the original request delivered to the trusted ingress, not a
// Request synthesized from a client-supplied URL or forwarded-host header.
// Neither body, headers, query nor a requested scope participate in selection.
export async function resolvePrototypeScope(request, registry, bindings) {
  let origin;
  try { origin = new URL(request.url).origin; } catch { throw new ScopeUnavailable(); }
  try {
    const first = await registry.resolve(origin);
    if (!validRoute(first, origin)) throw new ScopeUnavailable();
    const binding = await bindings.lookup(first.project_id);
    if (!binding || binding.project_id !== first.project_id || binding.origin !== first.origin ||
        binding.object_name !== first.object_name || binding.generation !== first.generation ||
        typeof binding.org_id !== 'string' || !binding.org_id ||
        typeof binding.database_id !== 'string' || !binding.database_id ||
        typeof binding.schema_id !== 'string' || !binding.schema_id ||
        !Number.isSafeInteger(binding.schema_version) || binding.schema_version < 1) throw new ScopeUnavailable();
    const current = await registry.resolve(origin);
    if (!validRoute(current, origin) || current.project_id !== first.project_id ||
        current.object_name !== first.object_name || current.generation !== first.generation) throw new ScopeUnavailable();
    return { projectId: first.project_id, orgId: binding.org_id, generation: first.generation,
      origin: first.origin, objectName: first.object_name, schemaId: binding.schema_id,
      schemaVersion: binding.schema_version, database: binding.database_id };
  } catch { throw new ScopeUnavailable(); }
}

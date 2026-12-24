// Disposable Miniflare v3 only. Read SQLite through a second, read-only
// connection, never through a Worker or a storage API during the load.
import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { isDeepStrictEqual as equal } from 'node:util';

const requireEvidence = (ok, label) => { if (!ok) throw Error(label); };
const hash = rows => createHash('sha256').update(JSON.stringify(rows)).digest('hex');
const integer = value => Number.isSafeInteger(value) && value >= 0;
const digest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const uuid = value => typeof value === 'string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(value);
const pageSize = 256;

// The starter matrix issues three keys and retires all three per project.
// Every subsequent scheduled key has exactly one issue and no revoke.
// Validate the actual ordered rows, including the terminal empty page.
export function readLifecycle(db, project, keys, probes = 0) {
  const retired = 3 + probes;
  const page = db.prepare(`SELECT a.id, a.operation, a.principal, a.key_id, a.successor, a.occurred_at,
      k.status, k.updated_at, k.expires_at, k.scopes, k.actor_id, r.project, r.request_id
    FROM mapi_lifecycle_audit a
    JOIN issued_api_keys k ON k.key_id = a.key_id
    JOIN mapi_issue_receipts r ON r.key_id = k.key_id AND r.request_id = k.request_id
    WHERE a.id > ? ORDER BY a.id LIMIT ?`);
  const issued = new Set(), revoked = new Set(), pages = [];
  let head = 0;
  for (;;) {
    const rows = page.all(head, pageSize);
    if (!rows.length) break;
    for (const row of rows) {
      requireEvidence(row.id === ++head && head <= keys + 2 * retired && row.project === project &&
        uuid(row.key_id) && row.updated_at && row.occurred_at && row.successor === null, 'audit scope or gap');
      if (row.operation === 'issue') {
        requireEvidence(!issued.has(row.key_id), 'duplicate issue');
        issued.add(row.key_id);
      } else {
        requireEvidence(row.operation === 'revoke' && issued.has(row.key_id) &&
          !revoked.has(row.key_id) && row.status === 2, 'unexpected lifecycle effect');
        revoked.add(row.key_id);
      }
    }
    pages.push(hash(rows));
  }
  const count = table => db.prepare('SELECT count(*) AS n FROM ' + table).get().n;
  requireEvidence(head === keys + 2 * retired && count('mapi_lifecycle_audit') === head &&
    issued.size === keys + retired && revoked.size === retired && count('issued_api_keys') === issued.size &&
    count('mapi_issue_receipts') === issued.size && count('mapi_rotation_receipts') === 0 &&
    db.prepare('SELECT count(*) AS n FROM issued_api_keys WHERE status = 1').get().n === keys,
    'incomplete lifecycle or extra effect');
  return { head, pages: pages.length, digest: hash(pages) };
}

function stores(root, role, count, inspect) {
  const dir = join(root, 'storage/v3/do', 'mapi-capacity-' + role);
  const files = readdirSync(dir, { withFileTypes: true }).filter(f => f.isFile() && /^[0-9a-f]{64}\.sqlite$/.test(f.name));
  requireEvidence(files.length === count, 'unexpected store count');
  const records = new Map();
  for (const file of files) {
    const db = new DatabaseSync(join(dir, file.name), { readOnly: true });
    try {
      db.exec('PRAGMA query_only=ON; BEGIN');
      const names = db.prepare('SELECT name FROM __miniflare_do_name').all();
      const name = names[0]?.name;
      requireEvidence(names.length === 1 && name && !records.has(name), 'missing or duplicate object');
      const schema = hash(db.prepare('SELECT type,name,tbl_name,sql FROM sqlite_schema ORDER BY type,name').all());
      records.set(name, { schema, ...inspect(db, name) });
    } finally { db.close(); }
  }
  return records;
}

// Only the two quiet boundaries are sampled. No private identifiers, SQL
// values or digests from these in-memory anchors enter the report.
export function readStores(root, scopes, origins, keys, probes = 0) {
  const registry = stores(root, 'app-ProjectRegistry', 1, db => ({
    routes: db.prepare('SELECT project_id,origin,object_name,generation,state FROM project_routes ORDER BY origin').all(),
  })).get('projects');
  requireEvidence(registry?.routes.length === 2, 'registry scope');
  const owners = stores(root, 'app-NextgenApplication', 2, db => {
    const fences = db.prepare('SELECT project_id,origin,object_name,generation,state,move_id FROM mapi_owner_fence').all();
    requireEvidence(fences.length === 1 && fences[0].move_id === null, 'owner fence');
    const { move_id, ...route } = fences[0];
    return { route, auditEvents: db.prepare('SELECT count(*) AS n FROM events').get().n };
  });
  const authorities = stores(root, 'talos-TalosProject', 2, (db, name) => {
    const index = scopes.findIndex(s => s.projectId === name);
    requireEvidence(index >= 0, 'unscoped authority');
    return readLifecycle(db, name, keys[index], index === 0 ? probes : 0);
  });
  return scopes.map(({ projectId }, i) => {
    const route = registry.routes.find(row => row.project_id === projectId);
    const owner = owners.get(route?.object_name), authority = authorities.get(projectId);
    requireEvidence(route?.origin === origins[i] && route.state === 'active' && route.generation === 1 &&
      equal(owner?.route, { ...route }) && authority, 'route or generation mismatch');
    return { registrySchema: registry.schema, owner, authority };
  });
}

export function checkBoundaries(first, last, lifetime) {
  const all = new Set();
  for (const snapshot of [first,last]) {
    requireEvidence(snapshot?.length === 2 && snapshot[0] && snapshot[1], 'missing project');
    const boots = new Set(), names = new Set(), projects = new Set();
    for (const [index, row] of snapshot.entries()) {
      const { owner, registry, talos, route, store, alarms } = row;
      for (const item of [owner, registry, talos]) {
        requireEvidence(uuid(item.bootId) && digest(item.schemaDigest) && integer(item.changes), 'invalid observation');
      }
      const head = index === 0 ? 7006 : 3006;
      requireEvidence(digest(store.registrySchema) && digest(store.owner.schema) && digest(store.authority.schema) &&
        digest(store.authority.digest) && store.authority.head === head &&
        store.authority.pages === Math.ceil(head / pageSize), 'missing store evidence');
      requireEvidence(integer(owner.auditEvents) && integer(owner.handlerStarts) && owner.auditEvents === store.owner.auditEvents &&
        typeof route.object_name === 'string' && route.object_name && typeof route.project_id === 'string' &&
        route.project_id && route.project_id === talos.project && route.state === 'active' && route.generation === 1 &&
        equal(route, store.owner.route) && talos.alarmScheduled === false && equal(alarms, {registry:null, owner:null, talos:null}), 'scope, alarm or audit mismatch');
      boots.add(owner.bootId).add(talos.bootId);
      names.add(route.object_name);
      projects.add(route.project_id);
    }
    requireEvidence(boots.size === 4 && !boots.has(snapshot[0].registry.bootId) &&
      names.size === 2 && projects.size === 2 && equal(snapshot[0].registry, snapshot[1].registry),
      'duplicate owner or conflicting registry');
    all.add(snapshot[0].registry.bootId);
  }
  requireEvidence(lifetime === (all.size === 1 ? 'same-instance' : 'reconstructed'), 'lifetime mismatch');
  for (const i of [0,1]) {
    const { registry: a, ...before } = first[i], { registry: b, ...after } = last[i];
    requireEvidence(a.schemaDigest === b.schemaDigest && a.changes === b.changes && equal(before, after), 'owner, schema or lifecycle change');
  }
  return { stable: true, owners: 2, alarmsAbsent: true,
    auditRows: first.map(row => row.store.authority.head),
    pages: first.map(row => row.store.authority.pages) };
}

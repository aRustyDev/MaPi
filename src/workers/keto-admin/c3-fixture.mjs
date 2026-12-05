// Opt-in private synthetic fixture helpers. Never expose these as HTTP routes.
import { assertOwnerFence } from '../../../worker/owner-fence.js';
import { installListRevision } from '../../experiments/keto-sqlite-do/owner-snapshot/list-revision.mjs';
import { decisionPolicy } from '../../experiments/keto-sqlite-do/owner-snapshot/keto-policy.mjs';

export const c3MemberIds = Object.freeze(['user_y_c1_b', 'user_z_c1_c']);
export function assertC3Scope(env, route) {
  if (env.MAPI_C3_FIXTURE_ENABLED !== '1' || !route ||
      !/^https:\/\/(?:a|b)-[a-f0-9]{32}\.keto-admin\.invalid$/.test(route.origin ?? '') ||
      route.origin !== env.MAPI_C3_FIXTURE_ORIGIN || route.projectId !== env.MAPI_C3_FIXTURE_PROJECT ||
      !/^proj_[A-Za-z0-9_-]{1,128}$/.test(route.projectId ?? '')) throw Error('C3 fixture scope denied');
}
export function seedC3Users(storage, env, route) {
  assertC3Scope(env, route);
  return storage.transactionSync(() => {
    assertOwnerFence(storage, route);
    const sql = storage.sql;
    const schema = sql.exec('SELECT schema_url FROM mapi_project WHERE project_id = ?', route.projectId).one().schema_url;
    for (const id of c3MemberIds) {
      if (sql.exec('SELECT id FROM users WHERE project_id = ? AND id = ?', route.projectId, id).toArray().length) throw Error('C3 fixture member exists');
      sql.exec("INSERT INTO users (project_id,id,schema_url,status,created_at,updated_at) VALUES (?,?,?,'active',1,1)", route.projectId,id,schema);
      sql.exec("INSERT INTO resource_scope_index (resource_id,resource_kind,project_id,created_at,updated_at) VALUES (?,'user',?,1,1)", id,route.projectId);
    }
    return [...c3MemberIds];
  });
}
export async function activateC3EarlierPolicy(storage, env, route) {
  assertC3Scope(env, route);
  const bytes = new TextEncoder().encode(decisionPolicy('list') + '\n// Earlier fixture policy artifact');
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).toHex();
  installListRevision(storage, route, digest);
}

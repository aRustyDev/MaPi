// Opt-in controls for the declared synthetic owners.
import { assertOwnerFence } from '../../../worker/owner-fence.js';
import { installListRevision, readListState } from '../../experiments/keto-sqlite-do/owner-snapshot/list-revision.mjs';
import { decisionPolicy } from '../../experiments/keto-sqlite-do/owner-snapshot/keto-policy.mjs';

export const c3MemberIds = Object.freeze(['user_y_c1_b', 'user_z_c1_c']);
export const c3UserId = /^user_[A-Za-z0-9_-]{1,128}$/;

const scopeBindings = new Map([
  ['alpha', ['a', 'MAPI_C3_FIXTURE_ORIGIN', 'MAPI_C3_FIXTURE_PROJECT']],
  ['beta', ['b', 'MAPI_C3_BETA_ORIGIN', 'MAPI_C3_BETA_PROJECT']],
  ['empty', ['b', 'MAPI_C3_EMPTY_ORIGIN', 'MAPI_C3_EMPTY_PROJECT']],
]);

export function c3Scope(env, lane) {
  const scope = scopeBindings.get(lane);
  if (!scope || env.MAPI_C3_FIXTURE_ENABLED !== '1' || env.MAPI_MAINTENANCE === '1') return null;
  const [prefix, originBinding, projectBinding] = scope;
  const origin = env[originBinding];
  const projectId = env[projectBinding];
  const match = /^https:\/\/([ab])-[a-f0-9]{32}\.keto-admin\.invalid$/.exec(origin ?? '');
  if (!match || match[1] !== prefix ||
      !/^proj_[A-Za-z0-9_-]{1,128}$/.test(projectId ?? '')) return null;
  return { origin, projectId };
}

export function assertC3Scope(env, route, lane = 'alpha') {
  const scope = c3Scope(env, lane);
  if (!scope || !route || route.origin !== scope.origin || route.projectId !== scope.projectId) {
    throw Error('C3 fixture scope denied');
  }
}

export function seedC3Users(storage, env, route, lane) {
  if (lane !== 'alpha' && lane !== 'beta') throw Error('C3 fixture seed scope denied');
  assertC3Scope(env, route, lane);
  return storage.transactionSync(() => {
    assertOwnerFence(storage, route);
    const sql = storage.sql;
    const schema = sql.exec('SELECT schema_url FROM mapi_project WHERE project_id = ?', route.projectId).one().schema_url;
    for (const id of c3MemberIds) {
      if (sql.exec('SELECT id FROM users WHERE project_id = ? AND id = ?', route.projectId, id).toArray().length) {
        throw Error('C3 fixture member exists');
      }
      sql.exec(`INSERT INTO users (project_id, id, schema_url, status, created_at, updated_at)
        VALUES (?, ?, ?, 'active', 1, 1)`, route.projectId, id, schema);
      sql.exec(`INSERT INTO resource_scope_index (resource_id, resource_kind, project_id, created_at, updated_at)
        VALUES (?, 'user', ?, 1, 1)`, id, route.projectId);
    }
    return [...c3MemberIds];
  });
}

export function c3Revision(storage) {
  const { sql } = storage;
  if (!sql.exec("SELECT 1 FROM sqlite_schema WHERE name = 'mapi_admin_list_revision'").toArray().length) return null;
  const { revision, policy_digest: policyDigest } = readListState({
    prepare: statement => ({ all: () => sql.exec(statement).toArray() }),
  });
  return { revision, policyDigest };
}

export async function activateC3EarlierPolicy(storage, env, route) {
  assertC3Scope(env, route);
  if (!c3Revision(storage)) throw Error('C3 fixture requires an initialized list');
  const bytes = new TextEncoder().encode(decisionPolicy('list') + '\n// Earlier fixture policy artifact');
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)).toHex();
  if (!installListRevision(storage, route, digest)) throw Error('C3 policy was already active');
  return c3Revision(storage);
}

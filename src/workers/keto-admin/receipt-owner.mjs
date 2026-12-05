import { assertOwnerFence } from '../../../worker/owner-fence.js';
import { setSQLiteErrorObserver } from '../../../worker/sql.js';
import { receiptCommand, receiptFixtureKey, receiptScope, sha256, tokenMatches } from './receipt-scope.mjs';

const restartKey = 'mapi.b3.receipt-restart';
const rollbackTrigger = 'mapi_b3_receipt_rollback';
const noReceipts = { total: 0, create201: 0, create202: 0, delete204: 0, committing: 0 };

function counts(sql, scope, generation, keyHash) {
  const { projectId, origin, actor, target } = scope;
  const effects = (filter, ...args) => sql.exec(`SELECT count(CASE WHEN revoked_at IS NULL THEN 1 END) AS active,
      count(revoked_at) AS revoked FROM authz_assignments WHERE project_id = ? ${filter}`,
    projectId, ...args).one();
  const audits = (filter, ...args) => sql.exec(`SELECT count(CASE WHEN event_type = 'authz.granted' THEN 1 END) AS granted,
      count(CASE WHEN event_type = 'authz.revoked' THEN 1 END) AS revoked
      FROM events WHERE project_id = ? AND entity_type = 'authz_assignment'
      AND event_type IN ('authz.granted', 'authz.revoked') ${filter}`, projectId, ...args).one();
  const exists = sql.exec("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'mapi_grant_receipts'").toArray().length;
  const receipts = exists ? sql.exec(`SELECT count(*) AS total,
      count(CASE WHEN r.action = 'create' AND r.status = 201 AND length(r.body) > 0 THEN 1 END) AS create201,
      count(CASE WHEN r.action = 'create' AND r.status = 202 AND r.body = '' THEN 1 END) AS create202,
      count(CASE WHEN r.action = 'delete' AND r.status = 204 AND r.body = '' THEN 1 END) AS delete204,
      count(CASE WHEN r.owner_generation = ? THEN 1 END) AS committing
      FROM mapi_grant_receipts AS r JOIN projects AS p ON p.id = r.project_id
      WHERE r.project_id = ? AND r.tenant_origin = ? AND r.dataset_epoch = p.created_at
        AND r.actor_type = 'user' AND r.actor_id = ? AND r.key_hash = ?`,
    generation, projectId, origin, actor, keyHash).one() : noReceipts;
  return {
    target: effects("AND principal_type = 'user' AND principal_id = ?", target),
    targetAudits: audits("AND json_extract(payload, '$.principal_type') = 'user' AND json_extract(payload, '$.principal_id') = ?", target),
    project: effects(''),
    projectAudits: audits(''),
    receipts,
    ownerGeneration: generation,
  };
}

function grantCounts(sql, { projectId, target, actor }, grantId) {
  const where = grantId ? 'AND id = ?' : 'AND revoked_at IS NULL';
  const args = grantId ? [projectId, target, grantId] : [projectId, target];
  const grants = sql.exec(`SELECT id, revoked_at IS NOT NULL AS revoked FROM authz_assignments
    WHERE project_id = ? AND principal_type = 'user' AND principal_id = ? AND relation = 'admin' ${where}`, ...args).toArray();
  if (grants.length !== 1) throw Error('Synthetic grant is not uniquely observable');
  const { id, revoked } = grants[0];
  const audit = sql.exec(`SELECT count(CASE WHEN event_type = 'authz.granted' THEN 1 END) AS granted,
      count(CASE WHEN event_type = 'authz.revoked' THEN 1 END) AS revoked,
      count(CASE WHEN actor_type = 'human' AND actor_id = ? AND event_type = 'authz.granted' THEN 1 END) AS actorGranted,
      count(CASE WHEN actor_type = 'human' AND actor_id = ? AND event_type = 'authz.revoked' THEN 1 END) AS actorRevoked
    FROM events WHERE project_id = ? AND entity_type = 'authz_assignment' AND entity_id = ?
      AND event_type IN ('authz.granted', 'authz.revoked')`, actor, actor, projectId, id).one();
  return { active: Number(!revoked), revoked, audit };
}

async function faultScope(scope, command) {
  const action = command.action === 'arm-create' ? 'create' : 'delete';
  // These are the fixed receipt payloads from maPiCreateGrantPayload and DeleteGrant.
  const payload = action === 'create' ? JSON.stringify({
    Relation: 'admin', ExpiresAt: null, UserID: scope.target, Identifier: '', TeamID: '', TeamName: '',
  }) : command.grantId;
  return {
    action,
    key: await sha256(receiptFixtureKey(scope.run, 'rollback')),
    fingerprint: await sha256('mapi-grant-v1\x00' + payload),
  };
}

// Expiration stops an interrupted fixture from faulting future requests.
// Disarm must still remove this schema object before any namespace handoff.
function armRollback(sql, scope, generation, command, fault, marker) {
  if (sql.exec("SELECT 1 FROM sqlite_schema WHERE name = ?", rollbackTrigger).toArray().length) throw Error('Fixture rollback already armed');
  if (fault.action === 'delete' && !sql.exec(`SELECT 1 FROM authz_assignments WHERE project_id = ?
      AND id = ? AND principal_type = 'user' AND principal_id = ? AND relation = 'admin' AND revoked_at IS NULL`,
    scope.projectId, command.grantId, scope.target).toArray().length) throw Error('Fixture grant unavailable');
  const expires = Math.floor(Date.now() / 1000) + 60;
  // SQLite DDL accepts no parameters. Interpolations are validated identifiers,
  // SHA-256 hex, fixed literals, and trusted integers.
  sql.exec(`CREATE TRIGGER ${rollbackTrigger} BEFORE INSERT ON mapi_grant_receipts
    WHEN NEW.project_id = '${scope.projectId}' AND NEW.tenant_origin = '${scope.origin}'
      AND NEW.actor_type = 'user' AND NEW.actor_id = '${scope.actor}'
      AND NEW.action = '${fault.action}' AND NEW.owner_generation = ${generation}
      AND NEW.dataset_epoch = (SELECT created_at FROM projects WHERE id = NEW.project_id)
      AND NEW.key_hash = '${fault.key}' AND NEW.fingerprint = '${fault.fingerprint}'
      AND unixepoch('now') < ${expires}
    BEGIN SELECT RAISE(ABORT, '${marker}'); END`);
  return { armed: true };
}

// Compose with the regular split owner or another private fixture mixin.
// Ordinary product ingress, SQLite binding, and transaction code are inherited.
export function withReceiptLifecycle(Base) {
  return class extends Base {
    #receiptBoot = crypto.randomUUID();
    #faultWitness;

    async receiptLifecycle(route, token, input, declaredScope) {
      const scope = receiptScope(this.env);
      const command = receiptCommand(input);
      if (!scope || !command || !tokenMatches(token, this.env.MAPI_B3_OWNER_TOKEN) ||
          route?.origin !== scope.origin || route.projectId !== scope.projectId ||
          declaredScope?.actor !== scope.actor || declaredScope.target !== scope.target) throw Error('Receipt fixture denied');

      const { action } = command;
      const storage = this.ctx.storage;
      const { sql } = storage;
      const check = () => {
        assertOwnerFence(storage, route);
        const { count } = sql.exec('SELECT count(*) AS count FROM users WHERE project_id = ? AND id IN (?, ?)',
          scope.projectId, scope.actor, scope.target).one();
        if (count !== 2) throw Error('Receipt fixture users unavailable');
      };
      if (action === 'restart' || action === 'restart-proof' || action === 'clear-restart') {
        const result = await storage.transaction(async txn => {
          check();
          if (action === 'clear-restart') return { cleared: await txn.delete(restartKey) };
          const dataset = sql.exec(`SELECT CAST(created_at AS TEXT) AS creation,
            (SELECT epoch FROM mapi_recovery_epoch) AS recovery FROM projects WHERE id = ?`, scope.projectId).one();
          if (typeof dataset.creation !== 'string' || typeof dataset.recovery !== 'string') {
            throw Error('Receipt fixture dataset unavailable');
          }
          const marker = await txn.get(restartKey);
          if (action === 'restart') {
            if (marker) throw Error('Receipt restart already requested');
            await txn.put(restartKey, {
              nonce: command.nonce, boot: this.#receiptBoot, generation: route.generation, ...dataset,
            });
            return;
          }
          const matches = marker?.nonce === command.nonce && marker.generation === route.generation &&
            marker.creation === dataset.creation && marker.recovery === dataset.recovery;
          return { restarted: matches && marker.boot !== this.#receiptBoot, ownerGeneration: route.generation };
        });
        if (action !== 'restart') return result;
        await storage.sync();
        this.ctx.abort('Synthetic B3 receipt owner restart');
      }

      const keyHash = action === 'observe' ? await sha256(receiptFixtureKey(scope.run, command.scenario)) : null;
      const fault = action === 'arm-create' || action === 'arm-delete' ? await faultScope(scope, command) : null;
      if (fault && this.env.MAPI_B3_ROLLBACK_ENABLED !== '1') throw Error('Receipt rollback disabled');
      return storage.transactionSync(() => {
        check();
        if (action === 'observe') return counts(sql, scope, route.generation, keyHash);
        if (action === 'grant-observe' || action === 'active-grant-observe') return grantCounts(sql, scope, command.grantId);
        if (action === 'fault-proof') {
          const { action: faultAction = null, hits = 0 } = this.#faultWitness ?? {};
          return { action: faultAction, hits };
        }
        if (action === 'disarm') {
          sql.exec(`DROP TRIGGER IF EXISTS ${rollbackTrigger}`);
          setSQLiteErrorObserver(storage, null);
          this.#faultWitness = undefined;
          return { armed: false };
        }
        const marker = `Synthetic B3 receipt failure ${crypto.randomUUID()}`;
        const result = armRollback(sql, scope, route.generation, command, fault, marker);
        const witness = { action: fault.action, hits: 0 };
        this.#faultWitness = witness;
        setSQLiteErrorObserver(storage, message => {
          if (message.includes(marker)) witness.hits++;
        });
        return result;
      });
    }
  };
}

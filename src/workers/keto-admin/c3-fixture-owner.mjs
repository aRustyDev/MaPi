import app, { NextgenApplication as ProductOwner, ProjectRegistry } from '../../../worker/phase1-owner.js';
import { assertOwnerFence } from '../../../worker/owner-fence.js';
import { projectSnapshot } from '../../experiments/keto-sqlite-do/owner-snapshot/projection.mjs';
import { listPolicyDigest } from '../../experiments/keto-sqlite-do/owner-snapshot/keto-policy.mjs';
import { installListRevision } from '../../experiments/keto-sqlite-do/owner-snapshot/list-revision.mjs';
import { classifyEvaluation } from '../../experiments/keto-sqlite-do/owner-snapshot/split-owner-host.mjs';
import { assertC3Scope, c3Revision, c3UserId, seedC3Users, activateC3EarlierPolicy } from './c3-fixture.mjs';
import { sha256, tokenMatches } from './receipt-scope.mjs';

export { ProjectRegistry };
export default app;

export class NextgenApplication extends ProductOwner {
  c3SeedUsers(token, route, lane = 'alpha') {
    this.#authorize(token, route, lane);
    return seedC3Users(this.ctx.storage, this.env, route, lane);
  }

  c3EarlierPolicy(token, route) {
    this.#authorize(token, route);
    return activateC3EarlierPolicy(this.ctx.storage, this.env, route);
  }

  async c3RestorePolicy(token, route) {
    this.#authorize(token, route);
    if (!c3Revision(this.ctx.storage)) throw Error('C3 fixture requires an initialized list');
    installListRevision(this.ctx.storage, route, await listPolicyDigest());
    return c3Revision(this.ctx.storage);
  }

  async c3State(token, route, lane = 'alpha') {
    this.#authorize(token, route, lane);
    const response = await this.env.MAPI_KETO_EVALUATOR.fetch('https://keto-evaluator.internal/c3-ready');
    if (!response.ok) throw Error('C3 evaluator identity unavailable');
    return {
      generation: route.generation,
      schemaVersion: this.ctx.storage.sql.exec('SELECT version FROM mapi_schema_version').one().version,
      ownerVersion: this.env.CF_VERSION_METADATA?.id,
      proxyVersion: (await response.json()).version,
      list: c3Revision(this.ctx.storage),
    };
  }

  async c3Point(token, route, action) {
    this.#authorize(token, route);
    const principal = action === 'point-denied' ? this.env.MAPI_C3_DENIED_USER : this.env.MAPI_C3_OUTAGE_USER;
    if (!['point-denied', 'point-outage'].includes(action) || !c3UserId.test(principal ?? '')) {
      throw Error('C3 point scope denied');
    }
    const { sql } = this.ctx.storage;
    if (!sql.exec('SELECT 1 FROM users WHERE project_id = ? AND id = ?', route.projectId, principal).toArray().length) {
      throw Error('C3 point scope denied');
    }
    const snapshot = projectSnapshot({ prepare: statement => ({ all: (...args) => sql.exec(statement, ...args).toArray() }) },
      route, principal);
    const binding = { project: route.projectId, principalType: 'user', principal, action: 'list', route };
    const body = JSON.stringify({ nonce: crypto.randomUUID(), binding, snapshot });
    const response = await this.env.C3_ORDINARY_EVALUATOR.fetch(new Request('https://keto-evaluator.internal/check', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body,
    }));
    return { decision: response.ok ? classifyEvaluation(await response.json(), await sha256(body)) : 'unavailable' };
  }

  #authorize(token, route, lane) {
    if (!tokenMatches(token, this.env.MAPI_C3_FIXTURE_TOKEN)) throw Error('C3 fixture denied');
    assertC3Scope(this.env, route, lane);
    assertOwnerFence(this.ctx.storage, route);
  }
}

import app, { NextgenApplication as ListingOwner, ProjectRegistry } from './c3-fixture-owner.mjs';
import { assertC3Scope, c3UserId } from './c3-fixture.mjs';
import { tokenMatches } from './receipt-scope.mjs';
import { withReceiptLifecycle } from './receipt-owner.mjs';
import { storageCommands } from './integrated-storage.mjs';
import { assertOwnerFence } from '../../../worker/owner-fence.js';
import { setSnapshotFailure } from '../../experiments/keto-sqlite-do/owner-snapshot/split-owner-host.mjs';

export { ProjectRegistry };
export default app;


export class NextgenApplication extends withReceiptLifecycle(ListingOwner) {
  #storageProbe;

  integratedStorage(route, token, command) {
    const principal = this.env.MAPI_INTEGRATED_STORAGE_ACTOR;
    if (this.env.MAPI_INTEGRATED_STORAGE_ENABLED !== '1' || !storageCommands.has(command) ||
        !tokenMatches(token, this.env.MAPI_C3_FIXTURE_TOKEN) || !c3UserId.test(principal ?? '')) {
      throw Error('Storage fixture denied');
    }
    assertC3Scope(this.env, route);
    assertOwnerFence(this.ctx.storage, route);
    const sql = this.ctx.storage.sql;
    if (command === 'storage-clear') {
      setSnapshotFailure(sql);
      this.#storageProbe = undefined;
      return { cleared: true };
    }
    if (command === 'storage-proof') {
      const probe = this.#storageProbe;
      return probe ? { action: probe.action, hits: probe.hits, expired: Date.now() >= probe.until } : { action: null, hits: 0 };
    }
    if (this.#storageProbe) throw Error('Storage fixture already armed');
    const action = command === 'fail-list' ? 'list' : 'create';
    const probe = { action, hits: 0, until: Date.now() + 30_000 };
    this.#storageProbe = probe;
    setSnapshotFailure(sql, (current, binding) => {
      if (Date.now() >= probe.until || probe.hits !== 0 || binding.action !== action ||
          binding.principal !== principal || current.origin !== route.origin || current.projectId !== route.projectId ||
          current.generation !== route.generation || current.objectName !== route.objectName) return;
      probe.hits++;
      throw Error('Scoped synthetic snapshot storage unavailable');
    });
    return { armed: action };
  }
}

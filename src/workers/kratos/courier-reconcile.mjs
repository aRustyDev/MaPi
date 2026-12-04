import { scanQueuedCourierIds } from './courier-scan.mjs';
import { claimCourierMessage } from './courier-lease.mjs';

// Construct per trusted network. Wakeups contain only a message ID and never
// select the network. A scheduler must bound total pages and begin new sweeps.
export function createCourierReconciler({ db, networkId, queue, leaseSeconds }) {
  return {
    async scanPage({ after = null, limit = 100 } = {}) {
      const page = await db.transaction(async tx => {
        await tx.query("SET LOCAL statement_timeout = '2s'");
        return scanQueuedCourierIds(tx, { networkId, after, limit });
      });
      // Do not advance a cursor until every wakeup was accepted. A retry may
      // emit duplicates; the durable lease independently arbitrates claims.
      for (const messageId of page.ids) await queue.send({ messageId });
      return { next: page.next, count: page.ids.length };
    },
    async claimWakeup(body) {
      if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length !== 1 || !Object.hasOwn(body, 'messageId')) {
        throw new TypeError('invalid courier wakeup');
      }
      return claimCourierMessage(db, { networkId, messageId: body.messageId, leaseSeconds });
    },
  };
}

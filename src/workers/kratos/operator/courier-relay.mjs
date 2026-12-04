import { DurableObject } from 'cloudflare:workers';
import { withCourierDatabase } from './courier-db.mjs';
import { scanQueuedCourierIds } from '../courier-scan.mjs';
import { claimCourierMessage } from '../courier-lease.mjs';

// One object per trusted configured network serializes each bounded sweep.
export class CourierSweep extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.pending = null;
    ctx.blockConcurrencyWhile(async () => ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS sweep (id INTEGER PRIMARY KEY CHECK(id=1), cursor TEXT)'));
  }
  async cursor() { return this.ctx.storage.sql.exec('SELECT cursor FROM sweep WHERE id=1').toArray()[0]?.cursor ?? null; }
  async sweep() {
    if (this.pending) return this.pending;
    this.pending = this.runSweep().finally(() => { this.pending = null; });
    return this.pending;
  }
  async runSweep() {
    const after = await this.cursor();
    const page = await withCourierDatabase(this.env.KRATOS_POSTGRES.connectionString, db => db.transaction(async tx => {
      await tx.query("SET LOCAL statement_timeout = '2s'");
      return scanQueuedCourierIds(tx, { networkId: this.env.KRATOS_NETWORK_ID, after, limit: 1 });
    }));
    for (const messageId of page.ids) await this.env.COURIER_QUEUE.send(messageId);
    // Failure or crash before this write repeats the page, never skips it.
    this.ctx.storage.sql.exec('INSERT INTO sweep (id,cursor) VALUES (1,?) ON CONFLICT(id) DO UPDATE SET cursor=excluded.cursor', page.next);
    return page.ids.length;
  }
}
export default {
  async scheduled(_event, env) {
    await env.COURIER_SWEEP.get(env.COURIER_SWEEP.idFromName(env.KRATOS_NETWORK_ID)).sweep();
  },
  async queue(batch, env) {
    for (const message of batch.messages) {
      try {
        await withCourierDatabase(env.KRATOS_POSTGRES.connectionString, db => claimCourierMessage(db, { networkId: env.KRATOS_NETWORK_ID, messageId: message.body, leaseSeconds: 30 }));
      } finally {
        // Until a fenced delivery outcome exists, neither successful claims nor
        // busy/unknown outcomes are acknowledgable. Recovery scans remain the
        // authority after Queue retry or retention limits are exhausted.
        message.retry({ delaySeconds: 30 });
      }
    }
  },
};

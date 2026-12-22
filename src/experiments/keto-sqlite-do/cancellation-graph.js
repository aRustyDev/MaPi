import { KetoGraph as Graph } from './worker.js';

// Only the loopback configuration exports this subclass. No fixture control
// is selected by an HTTP header or by an untrusted graph identifier.
export class KetoGraph extends Graph {
  counts() {
    const count = table => this.ctx.storage.sql.exec('SELECT count(*) AS n FROM ' + table).one().n;
    return { tuples: count('tuples'), receipts: count('tuple_mutation_receipts') };
  }

  async rollback(body, key) {
    const controller = new AbortController();
    let staged;
    const result = await super.patch(body, undefined, key, controller.signal, () => {
      staged = this.counts();
      controller.abort();
    });
    return { result, staged, after: this.counts() };
  }

  async pending(body, key, signal, entered) {
    if (!(signal instanceof AbortSignal) || signal.aborted) throw Error('missing live RPC signal');
    const before = this.counts();
    const aborted = new Promise(resolve => signal.addEventListener('abort', () => resolve(true), { once:true }));
    let timer;
    try {
      await entered();
      const arrived = await Promise.race([aborted, new Promise(resolve => {
        timer = setTimeout(() => resolve(false), 3000);
      })]);
      if (!arrived) throw Error('RPC abort missing');
      const result = await super.patch(body, undefined, key, signal);
      return { before, after:this.counts(), arrived, result };
    } finally { clearTimeout(timer); }
  }

  async measured(body, mode) {
    const controller = new AbortController();
    const start = performance.now();
    const counts = { queries:0, rows:0, callbacks:0 };
    let stoppedAt, stopTime, timer;
    const cancel = () => {
      stoppedAt = counts.queries;
      stopTime = performance.now();
      controller.abort();
    };
    const afterRead = () => {
      if (counts.queries !== 1) return;
      if (mode === 'inside') cancel();
      if (mode === 'queued') timer = setTimeout(cancel, 0);
    };
    counts.afterRead = afterRead;
    const result = super.check(body, undefined, controller.signal, counts);
    const returned = performance.now();
    const atReturn = controller.signal.aborted;
    if (timer !== undefined && !controller.signal.aborted) {
      await new Promise(resolve => controller.signal.addEventListener('abort', resolve, {once:true}));
    }
    delete counts.afterRead;
    // The raw decision never crosses the binding after cancellation.
    return { ...counts, atReturn, stoppedAt, cancelled:controller.signal.aborted,
      status:controller.signal.aborted ? 503 : result.status,
      allowed:!controller.signal.aborted && result.allowed === true,
      reactorStatus:result.status, elapsedMs:returned-start,
      residualMs:atReturn ? returned-stopTime : null };
  }
}

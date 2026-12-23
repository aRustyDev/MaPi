import { KetoGraph as Graph } from './worker.js';

// A private exception crosses the synchronous Wasm import. It is caught
// outside keto_check, never translated into a valid empty tuple page.
const checkpoint = Symbol('checkpoint');
const tick = () => new Promise(resolve => setTimeout(resolve, 0));

function measurements() {
  return { queries:0, rows:0, requestBytes:0, callbacks:0, memory:0,
    initMs:0, invokeMs:0, hostMs:0, unwinds:0, traps:0, restarts:0 };
}

function observe(counts, afterRead) {
  counts.wrapRead = (reader, generation) => (...args) => {
    const start = performance.now();
    const size = reader.read(...args);
    counts.hostMs += performance.now() - start;
    if (!reader.failed()) afterRead(generation);
    return size;
  };
  counts.onTrap = error => {
    if (error === checkpoint) counts.unwinds++;
    else counts.traps++;
  };
  return counts;
}

function sample(counts) {
  const { wrapRead, onTrap, ...values } = counts;
  return values;
}

// Only the loopback configuration exports this subclass. No fixture control
// is selected by an HTTP header or by an untrusted graph identifier.
export class KetoGraph extends Graph {
  // Only this isolated DO opts into JS Promise Integration. Suspend the same
  // Wasm invocation at a tuple boundary. No cursor or transaction spans a
  // yield. A mutation invalidates both positive and negative in-flight reads.
  async #evaluate(body, signal, counts, hook) {
    const unavailable = { status:503 };
    if (!WebAssembly.Suspending || !WebAssembly.promising) return unavailable;
    counts.suspend = true;
    counts.suspensions = 0;
    counts.yieldMs = 0;
    let revision;
    observe(counts, () => {});
    counts.wrapRead = (reader, generation) => {
      revision = generation;
      const guard = () => {
        if (signal?.aborted || !this.current(generation)) throw checkpoint;
      };
      return new WebAssembly.Suspending(async (...args) => {
        guard();
        const start = performance.now();
        const size = reader.read(...args);
        counts.hostMs += performance.now() - start;
        if (reader.failed()) throw checkpoint;
        const pause = performance.now();
        counts.suspensions++;
        if (hook) await hook(counts.queries);
        await tick();
        counts.yieldMs += performance.now() - pause;
        guard();
        return size;
      });
    };
    const answer = await super.check(body, undefined, signal, counts);
    if (signal?.aborted || (revision && !this.current(revision))) return unavailable;
    return answer;
  }

  check(body, fault, signal) {
    if (fault !== undefined) return {status:503};
    return this.#evaluate(body, signal, measurements());
  }

  async suspended(body, mode, signal, entered) {
    const counts = measurements();
    const controller = new AbortController();
    const joined = AbortSignal.any([controller.signal,signal]);
    const start = performance.now();
    let timer, requested, watchdog;
    try {
      if (mode === 'budget') counts.queryLimit = 1;
      const result = await this.#evaluate(body, joined, counts, async n => {
        if (mode === 'fault') throw new WebAssembly.RuntimeError('redaction-sentinel');
        if (n !== (mode === 'later' ? 4 : 1)) return;
        if (mode === 'queued' || mode === 'later') {
          requested = n;
          timer = setTimeout(() => controller.abort(), 0);
        } else if (entered) {
          const timeout = new Promise((_, reject) => {
            watchdog = setTimeout(() => reject(Error('checkpoint timeout')), 3000);
          });
          await Promise.race([entered(),timeout]);
          if (mode === 'rpc' && !joined.aborted) await Promise.race([timeout,
            new Promise(resolve => joined.addEventListener('abort',resolve,{once:true}))]);
        }
      });
      return {...sample(counts), status:result.status, allowed:result.allowed === true,
        cancelled:joined.aborted, afterRequestQueries:requested ? counts.queries-requested : null,
        elapsedMs:performance.now()-start};
    } finally { clearTimeout(timer); clearTimeout(watchdog); }
  }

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
    const counts = measurements();
    let stoppedAt, stopTime, timer, requestedAt, requestedMs;
    const cancel = () => {
      stoppedAt = counts.queries;
      stopTime = performance.now();
      controller.abort();
    };
    const afterRead = () => {
      if (counts.queries === 1 && ['inside','queued'].includes(mode)) {
        requestedAt = counts.queries;
        requestedMs = performance.now();
        if (mode === 'inside') cancel();
        else timer = setTimeout(cancel, 0);
      }
      if (mode === 'fault') throw new WebAssembly.RuntimeError('redaction-sentinel');
      if (controller.signal.aborted) throw checkpoint;
    };
    const result = super.check(body, undefined, controller.signal, observe(counts, afterRead));
    const returned = performance.now();
    const atReturn = controller.signal.aborted;
    if (timer !== undefined && !controller.signal.aborted) {
      await new Promise(resolve => controller.signal.addEventListener('abort', resolve, {once:true}));
    }
    // The raw decision never crosses the binding after cancellation.
    return { ...sample(counts), atReturn, stoppedAt, cancelled:controller.signal.aborted,
      status:controller.signal.aborted ? 503 : result.status,
      allowed:!controller.signal.aborted && result.allowed === true,
      reactorStatus:result.status, elapsedMs:returned-start,
      afterRequestQueries:controller.signal.aborted ? counts.queries - requestedAt : null,
      afterRequestMs:controller.signal.aborted ? returned - requestedMs : null,
      residualQueries:controller.signal.aborted ? counts.queries - stoppedAt : null,
      residualMs:atReturn ? returned-stopTime : null };
  }

  // Local read-only prototype. Never keep a transaction, reactor, tuple
  // result or positive decision across the yield. Both passes share counters.
  async cooperative(body, mode, signal, entered) {
    const counts = measurements();
    const start = performance.now();
    const finish = (reason, result) => ({
      ...sample(counts), elapsedMs:performance.now()-start, reason,
      status:result?.status ?? 503, allowed:result?.status === 200 && result.allowed === true,
      cancelled:signal.aborted, generation:result?.generation,
    });
    if (signal.aborted) return finish('cancelled');
    let generation, queued;
    const localAbort = new AbortController();
    signal = AbortSignal.any([signal, localAbort.signal]);
    if (mode === 'budget') counts.queryLimit = 1;
    const first = super.check(body, undefined, signal, observe(counts, current => {
      generation = current;
      // Same scheduling point as measured('queued'), with no RPC barrier.
      if (mode === 'queued') queued = setTimeout(() => localAbort.abort(), 0);
      throw checkpoint;
    }));
    if (first.status !== 503 || counts.unwinds !== 1 || counts.queries !== 1 ||
        !this.current(generation)) {
      clearTimeout(queued);
      return finish('checkpoint-failed');
    }

    const paused = performance.now();
    let timeout;
    try {
      if (entered) {
        const watchdog = new Promise((_, reject) => {
          timeout = setTimeout(() => reject(Error('checkpoint timeout')), 3000);
        });
        await Promise.race([entered(), watchdog]);
        if (['abort','deadline'].includes(mode) && !signal.aborted) {
          await Promise.race([new Promise(resolve =>
            signal.addEventListener('abort', () => resolve(), {once:true})), watchdog]);
        }
      }
      await tick();
    } catch {
      return finish('barrier-failed');
    } finally { clearTimeout(timeout); clearTimeout(queued); }
    counts.yieldMs = performance.now() - paused;
    if (signal.aborted) return finish('cancelled');
    if (!this.current(generation)) return finish('changed');

    counts.restarts++;
    const result = super.check(body, mode === 'restart-failure' ? 'read' : undefined,
      signal, observe(counts, () => {
        if (signal.aborted) throw checkpoint;
      }));
    if (signal.aborted) return finish('cancelled');
    if (!this.current(generation)) return finish('changed');
    return finish(result.status === 200 ? 'completed' : 'unavailable', result);
  }
}

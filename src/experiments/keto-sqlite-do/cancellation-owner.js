// Loopback entry only. Exercise the real ingress, owner and private Wasm
// evaluator. No client selects a fault or supplies a cancellation identifier.
import { AsyncLocalStorage } from 'node:async_hooks';
import { setSnapshotFailure } from './owner-snapshot/split-owner-host.mjs';
import app, { NextgenApplication as Owner } from '../../../worker/phase1-owner.js';
import { isAdminManagementRoute } from '../../../worker/management-proxy.js';
export { ProjectRegistry } from '../../../worker/phase1-owner.js';

const invocation = new AsyncLocalStorage();

async function evaluate(binding, url, init) {
  const state = invocation.getStore();
  if (!state) return binding.fetch(url, init);
  const { signal, mode, metrics, cancel } = state;
  if (mode === 'deadline') {
    const timeout = AbortSignal.timeout(10);
    await new Promise(resolve => timeout.addEventListener('abort', resolve, { once:true }));
    metrics.expired = timeout.aborted;
    timeout.throwIfAborted();
  }
  signal.throwIfAborted();
  metrics.dispatches++;
  const start = performance.now();
  const hop = crypto.randomUUID();
  const headers = new Headers(init.headers);
  headers.set('x-keto-local-hop', hop);
  const response = await binding.fetch(url, { ...init, headers, signal });
  const bytes = await response.arrayBuffer();
  metrics.elapsedMs = performance.now() - start;
  if (!response.ok || response.headers.get('x-keto-local-evaluated') !== '1') {
    throw Error('private evaluator incomplete');
  }
  if (response.headers.get('x-keto-local-hop') !== hop) throw Error('private hop mismatch');
  metrics.hop = hop;
  const duration = response.headers.get('x-keto-local-ms');
  if (!duration || !Number.isFinite(Number(duration))) throw Error('private timing missing');
  metrics.evaluatorMs = Number(duration);
  metrics.completed = true;
  const allowed = JSON.parse(new TextDecoder().decode(bytes)).allowed;
  if (mode === 'held' && allowed === true) {
    // Trigger at ingress only after a real positive private result. Require
    // delivery to this invocation before releasing anything to owner replay.
    const arrived = new Promise(resolve => signal.addEventListener('abort', resolve, { once:true }));
    await cancel();
    let timer;
    try {
      await Promise.race([arrived, new Promise(resolve => { timer = setTimeout(resolve, 2000); })]);
    } finally { clearTimeout(timer); }
    metrics.observed = signal.aborted;
    if (!metrics.observed) throw Error('RPC signal missing');
  }
  signal.throwIfAborted();
  return new Response(bytes, response);
}

export class NextgenApplication extends Owner {
  constructor(ctx, env) {
    super(ctx, { ...env, MAPI_KETO_EVALUATOR: {
      fetch: (url, init) => evaluate(env.MAPI_KETO_EVALUATOR, url, init),
    } });
    // This existing fixture hook runs immediately before snapshotWithRevision.
    // Count admissions independently of the downstream binding, even on error.
    setSnapshotFailure(ctx.storage.sql, () => {
      const state = invocation.getStore();
      if (state) state.metrics.snapshotReads++;
    });
  }

  async handleRequest(request, route, mode, signal, cancel) {
    if (!mode) return super.handleRequest(request, route);
    const sql = this.ctx.storage.sql;
    const count = table => sql.exec('SELECT count(*) AS n FROM ' + table).one().n;
    const snapshot = () => [
      count('authz_assignments'),
      sql.exec("SELECT count(*) AS n FROM events WHERE event_type IN ('authz.granted','authz.revoked')").one().n,
      sql.exec("SELECT 1 FROM sqlite_schema WHERE name='mapi_grant_receipts'").toArray().length
        ? count('mapi_grant_receipts') : 0,
    ];
    const start = performance.now();
    const before = snapshot();
    const metrics = { mode, snapshotReads:0, dispatches:0 };
    const result = await invocation.run({ mode, signal, cancel, metrics },
      () => super.handleRequest(request, route));
    metrics.deltas = snapshot().map((value,i) => value - before[i]);
    metrics.durationMs = performance.now() - start;
    metrics.status = result.status;
    metrics.empty = !result.body;
    return { result, metrics };
  }
}

export default {
  async fetch(request, env) {
    if (!isAdminManagementRoute(request.method, new URL(request.url).pathname)) return app.fetch(request, env);
    const trace = crypto.randomUUID();
    const started = performance.now();
    const spans = [];
    let ownerLookups = 0;
    const namespace = {
      getByName(name) {
        ownerLookups++;
        const owner = env.NEXTGEN_APPLICATION.getByName(name);
        return {
          status: (...args) => owner.status(...args),
          identity: () => owner.identity(),
          async handleRequest(body, route) {
            for (const mode of ['deadline','held','recovery']) {
              const control = new AbortController();
              const signal = AbortSignal.any([request.signal, control.signal]);
              signal.throwIfAborted();
              const { result, metrics } = await owner.handleRequest(body, route, mode, signal,
                () => control.abort());
              spans.push(metrics);
              // A denied or unauthenticated request cannot be used as a
              // successful fault probe. Preserve the authoritative denial.
              if (mode === 'recovery' && request.method === 'DELETE' && result.status === 204 &&
                  metrics.deltas[1] === 1 && metrics.deltas[2] === 1) {
                // Only a novel, committed revoke loses its reply. A fresh GET
                // must run through ingress before the client retries this key.
                metrics.withheld = true;
                control.abort();
                return { status:503, headers:{}, body:null };
              }
              if (mode === 'recovery' || result.status !== 503) return result;
              if (!metrics.empty || metrics.deltas.some(Boolean) ||
                  !(mode === 'deadline' ? metrics.expired : metrics.observed)) throw Error('fault mismatch');
            }
          },
        };
      },
    };
    const response = await app.fetch(request, { ...env, NEXTGEN_APPLICATION:namespace });
    if (request.signal.aborted) return new Response(null, {status:503});
    const outgoing = new Response(response.body, response);
    outgoing.headers.set('x-keto-local-trace', JSON.stringify({
      trace, method:request.method, ownerLookups, decisionMs:performance.now() - started, spans,
      snapshotReads:spans.reduce((n,s) => n+s.snapshotReads, 0),
      dispatches:spans.reduce((n,s) => n+s.dispatches, 0),
    }));
    return outgoing;
  },
};

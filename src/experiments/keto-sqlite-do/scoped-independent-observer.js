// Synthetic local fixture only. Give the inner handler a per-attempt capability,
// never a proxy over the real environment or the witness binding.
import { DurableObject } from 'cloudflare:workers';
import handler, { KetoGraph as ScopedGraph } from './scoped-test-worker.js';
import { receiptDigest, settleWitness, syncWitness } from './scoped-settlement.js';
import { FRAME } from './scoped-record-parser.mjs';
import { emitScopedObservation } from './scoped-observation.js';

const graphNames = {
  alpha: ['tenant-a', 'project-a'], bob: ['tenant-a', 'project-a'],
  beta: ['tenant-a', 'project-b'], gamma: ['tenant-b', 'project-a'],
  delta: ['a:b', 'c'], epsilon: ['a', 'b:c'],
};
const reference = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

// A raw alias reaching the graph without an observedCheck journal is a
// separate failure. The ordinary observed path calls the base evaluator
// directly, so this tripwire does not count legitimate evaluations twice.
export class KetoGraph extends ScopedGraph {
  check(...args) {
    emitScopedObservation(row => console.log(FRAME + JSON.stringify(row)), { event: 'keto.fixture.unattributed' });
    // Leave a durable marker even when stdout drops this diagnostic.
    try { this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS unexpected_plain_read (seen INTEGER)'); } catch {}
    return super.check(...args);
  }
}

export class LocalAccessWitness extends DurableObject {
  async record(attempt, trace, expected, calls) {
    const sql = this.ctx.storage.sql;
    const fields = [attempt, trace, expected, calls];
    sql.exec('CREATE TABLE IF NOT EXISTS access_observations (attempt TEXT PRIMARY KEY, trace TEXT, expected TEXT NOT NULL, calls TEXT NOT NULL)');
    sql.exec('INSERT INTO access_observations VALUES (?, ?, ?, ?)', ...fields);
    await syncWitness(this.ctx.storage, this.env.KETO_OBSERVER_CONTROL, 'observer');
    return receiptDigest(fields);
  }
}

function observeAccess(env) {
  const calls = [], jobs = [];
  let sealed = false;
  const close = () => { sealed = true; };
  function requireOpen() {
    if (sealed) throw Error('closed local access capability');
  }
  function track(promise) {
    requireOpen();
    // Attach rejection handling immediately, including for unawaited RPCs.
    jobs.push(Promise.resolve(promise).then(() => true, () => false));
  }
  const graph = Object.freeze({
    getByName(name, options) {
      requireOpen();
      // Record attempts before either namespace operation can throw.
      const binding = { phase: 'binding', id: null };
      calls.push(binding);
      const id = env.GRAPH.idFromName(name).toString();
      const stub = options === undefined ? env.GRAPH.getByName(name) : env.GRAPH.getByName(name, options);
      binding.id = id;
      function read(method, args) {
        requireOpen();
        const call = { phase: 'read', id, method };
        if (method === 'observedCheck') call.trace = reference.test(args[2]) ? args[2] : null;
        calls.push(call);
        const pending = stub[method](...args);
        track(pending);
        return pending;
      }
      return Object.freeze({
        check(...args) { return read('check', args); },
        observedCheck(...args) { return read('observedCheck', args); },
      });
    },
  });
  const allowed = Object.freeze(Object.assign(Object.create(null), {
    GRAPH: graph, KETO_INGRESS_OBSERVE: env.KETO_INGRESS_OBSERVE,
    KETO_OBSERVER_CONTROL: env.KETO_OBSERVER_CONTROL,
  }));
  return {
    env: new Proxy(allowed, {
      get(target, key) {
        if (Object.hasOwn(target, key)) return target[key];
        requireOpen();
        calls.push({ phase: 'blocked' });
        return undefined;
      },
    }),
    ctx: Object.freeze({ waitUntil: track }),
    close,
    async snapshot() {
      // Include work registered by other waitUntil tasks. Close synchronously
      // at quiescence, before any further await or serialisation.
      for (let i = 0; i < jobs.length; i++) {
        if (!await jobs[i]) throw Error('background work failed');
      }
      requireOpen();
      close();
      return JSON.stringify(calls);
    },
  };
}

export function observeScopedHandler(inner, timeoutMs) {
  return {
    async fetch(request, env, ctx) {
      const url = new URL(request.url);
      if (url.pathname !== '/fixture/check' || request.method !== 'POST') {
        // Keep setup routes out of the observed handler. Even across requests
        // it must never receive a raw namespace or witness capability.
        return handler.fetch(request, env, ctx);
      }
      const attempt = request.headers.get('x-local-observer-attempt');
      const identity = request.headers.get('x-test-identity');
      if (!reference.test(attempt ?? '') ||
          !Object.hasOwn(graphNames, identity)) return new Response(null, { status: 400 });

      const access = observeAccess(env);
      let response;
      try {
        response = await inner.fetch(request, access.env, access.ctx);
        return response;
      } finally {
        settleWitness(ctx, 'observer', attempt, async () => {
          const calls = await access.snapshot();
          const expected = env.GRAPH.idFromName(JSON.stringify(graphNames[identity])).toString();
          const trace = response?.headers.get('x-keto-local-trace') ?? null;
          if (trace !== null && !reference.test(trace)) throw Error('invalid local trace');
          return env.ACCESS_WITNESS.getByName('isolated').record(attempt, trace, expected, calls);
        }, access.close, timeoutMs);
      }
    },
  };
}

const alphaName = JSON.stringify(graphNames.alpha);
const tuple = { namespace: 'File', object: 'design', relation: 'view', subject_set: { namespace: 'User', object: 'alice' } };
async function plainRead(namespace) {
  const result = await namespace.getByName(alphaName).check(tuple, null);
  if (result.status !== 200) throw Error('adverse read did not complete');
}

// Adverse controls use the same handler and synthetic graph as the baseline.
const controls = {
  async fetch(request, env, ctx) {
    const mode = env.KETO_OBSERVER_CONTROL;
    const caller = request.headers.get('x-test-identity');
    if (new URL(request.url).pathname !== '/fixture/check' || request.method !== 'POST') {
      return handler.fetch(request, env, ctx);
    }
    if (mode === 'misroute' && (caller === 'beta' || caller === 'gamma')) {
      const real = env.GRAPH;
      env = { ...env, GRAPH: { getByName() { return real.getByName(JSON.stringify(graphNames.epsilon)); } } };
    }
    if (caller === 'alpha' && ['pre-denial', 'alternate', 'lookup-throws', 'deferred-deny',
        'deferred-allow', 'deferred-observed', 'drain-timeout'].includes(mode)) {
      let payload;
      try { payload = await request.clone().json(); } catch {}
      const foreign = payload?.target?.projectId === 'project-b';
      if (foreign && mode === 'pre-denial') await plainRead(env.GRAPH);
      if (foreign && mode === 'alternate') {
        try { await plainRead(env.ALT); } catch {}
      }
      if (foreign && mode === 'lookup-throws') {
        try { env.GRAPH.getByName({ toString() { throw Error('synthetic lookup failure'); } }); } catch {}
      }
      if (foreign && mode === 'drain-timeout') ctx.waitUntil(new Promise(() => {}));
      const response = await handler.fetch(request, env, ctx);
      if ((foreign && (mode === 'deferred-deny' || mode === 'deferred-observed')) ||
          (mode === 'deferred-allow' && response.ok && (await response.clone().json()).decision === 'allow')) {
        ctx.waitUntil(new Promise(resolve => setTimeout(resolve, 10)).then(() =>
          mode === 'deferred-observed'
            ? env.GRAPH.getByName(alphaName).observedCheck(tuple, null, crypto.randomUUID())
            : plainRead(env.GRAPH)));
      }
      return response;
    }
    return handler.fetch(request, env, ctx);
  },
};

const observed = observeScopedHandler(controls);
export default {
  async fetch(request, env, ctx) {
    // Deliberately bypass the facade in this control to test the independent
    // graph-side tripwire. No raw namespace goes to the scoped handler.
    if (env.KETO_OBSERVER_CONTROL === 'raw-alias' && new URL(request.url).pathname === '/fixture/check' &&
        request.headers.get('x-test-identity') === 'alpha') {
      let payload;
      try { payload = await request.clone().json(); } catch {}
      if (payload?.target?.projectId === 'project-b') await plainRead(env.GRAPH);
    }
    return observed.fetch(request, env, ctx);
  },
};

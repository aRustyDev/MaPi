// Local fixture wrapper: it owns the proxy and journal independently of the
// scoped handler. It is not a production authentication or tracing service.
import { DurableObject } from 'cloudflare:workers';
import handler, { KetoGraph } from './scoped-test-worker.js';
export { KetoGraph };

const graphNames = {
  alpha: ['tenant-a', 'project-a'], bob: ['tenant-a', 'project-a'],
  beta: ['tenant-a', 'project-b'], gamma: ['tenant-b', 'project-a'],
  delta: ['a:b', 'c'], epsilon: ['a', 'b:c'],
};

export class LocalAccessWitness extends DurableObject {
  async record(attempt, expected, calls) {
    const sql = this.ctx.storage.sql;
    sql.exec('CREATE TABLE IF NOT EXISTS access_observations (attempt TEXT PRIMARY KEY, expected TEXT NOT NULL, calls TEXT NOT NULL)');
    sql.exec('INSERT INTO access_observations VALUES (?, ?, ?)', attempt, expected, JSON.stringify(calls));
    await this.ctx.storage.sync();
  }
}

export function observeScopedHandler(inner) { return {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const attempt = request.headers.get('x-local-observer-attempt');
    const identity = request.headers.get('x-test-identity');
    if (url.pathname !== '/fixture/check' || request.method !== 'POST') {
      return inner.fetch(request, env, ctx);
    }
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(attempt ?? '') || !graphNames[identity]) {
      return new Response(null, { status: 400 });
    }
    const expected = env.GRAPH.idFromName(JSON.stringify(graphNames[identity])).toString();
    const calls = [];
    const namespace = {
      getByName(name, options) {
        const id = env.GRAPH.idFromName(name).toString();
        const stub = options === undefined ? env.GRAPH.getByName(name) : env.GRAPH.getByName(name, options);
        calls.push({ phase: 'binding', id });
        return {
          check(...args) { calls.push({ phase: 'read', id, method: 'check' }); return stub.check(...args); },
          observedCheck(...args) { calls.push({ phase: 'read', id, method: 'observedCheck' }); return stub.observedCheck(...args); },
        };
      },
    };
    const scopedEnv = new Proxy(env, {
      get(target, key) { return key === 'GRAPH' ? namespace : Reflect.get(target, key, target); },
    });
    try { return await inner.fetch(request, scopedEnv, ctx); }
    finally {
      try { await env.ACCESS_WITNESS.getByName('isolated').record(attempt, expected, calls); } catch {}
    }
  },
}; }

// The adverse controls are local-only and run behind the observer. They
// reproduce two concrete verifier failures without altering the handler.
const controls = {
  async fetch(request, env, ctx) {
    const mode = env.KETO_OBSERVER_CONTROL;
    const caller = request.headers.get('x-test-identity');
    const url = new URL(request.url);
    if (url.pathname === '/fixture/check' && request.method === 'POST') {
      if (mode === 'pre-denial' && caller === 'alpha') {
        let payload;
        try { payload = await request.clone().json(); } catch {}
        if (payload?.target && (payload.target.tenantId !== 'tenant-a' || payload.target.projectId !== 'project-a')) {
          const tuple = { namespace: 'File', object: 'design', relation: 'view', subject_set: { namespace: 'User', object: 'alice' } };
          const result = await env.GRAPH.getByName(JSON.stringify(graphNames.alpha)).check(tuple, null);
          if (result.status !== 200 || !result.allowed) throw Error('adverse read did not complete');
        }
      }
      if (mode === 'misroute' && (caller === 'beta' || caller === 'gamma')) {
        const real = env.GRAPH;
        const redirected = { getByName() { return real.getByName(JSON.stringify(graphNames.epsilon)); } };
        env = new Proxy(env, { get(target, key) { return key === 'GRAPH' ? redirected : Reflect.get(target, key, target); } });
      }
    }
    return handler.fetch(request, env, ctx);
  },
};

export default observeScopedHandler(controls);

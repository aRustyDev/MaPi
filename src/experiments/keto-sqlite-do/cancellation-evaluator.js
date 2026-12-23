// Local evidence boundary around the unchanged snapshot evaluator.
import evaluator from './owner-snapshot/evaluator-worker.mjs';

export default {
  async fetch(request, env) {
    request.signal.throwIfAborted();
    const hop = request.headers.get('x-keto-local-hop');
    if (!/^[a-f0-9-]{36}$/.test(hop)) return new Response(null, { status: 503 });
    const start = performance.now();
    const response = await evaluator.fetch(request, env);
    response.headers.set('x-keto-local-hop', hop);
    response.headers.set('x-keto-local-ms', String(performance.now() - start));
    request.signal.throwIfAborted();
    if (response.ok) response.headers.set('x-keto-local-evaluated', '1');
    return response;
  },
};

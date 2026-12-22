// Local evidence boundary around the unchanged snapshot evaluator.
import evaluator from './owner-snapshot/evaluator-worker.mjs';

export default {
  async fetch(request, env) {
    request.signal.throwIfAborted();
    const response = await evaluator.fetch(request, env);
    request.signal.throwIfAborted();
    if (response.ok) response.headers.set('x-keto-local-evaluated', '1');
    return response;
  },
};

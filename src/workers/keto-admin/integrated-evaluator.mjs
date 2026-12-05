import { c3Evaluate } from './c3-evaluator.mjs';
import race from './race-evaluator.mjs';
export { AdminRaceControl, AdminRaceHold } from './race-evaluator.mjs';

export default {
  fetch(request, env) {
    // C3 intercepts its one scoped list. Remaining calls keep the existing
    // A3 hold semantics and reach the same pinned evaluator.
    return c3Evaluate(request, { ...env, EVALUATOR: { fetch: input => race.fetch(input, env) } });
  },
};

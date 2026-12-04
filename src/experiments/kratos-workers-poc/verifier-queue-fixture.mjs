// Local-only fixture: exercise the actual private verifier Worker forwarding
// code against a separately started synthetic native verifier process.
import worker, { VerifierContainer } from './verifier-worker.mjs';
export default {
  fetch(request, env) {
    const port = { fetch(req) { const source = new URL(req.url); return fetch(new Request(env.NATIVE_ORIGIN + source.pathname, req)); } };
    const obj = {env, starting:Promise.resolve(), ctx:{container:{getTcpPort: () => port}}};
    const binding = {getByName: () => ({fetch: req => VerifierContainer.prototype.fetch.call(obj, req)})};
    return worker.fetch(request, {...env, VERIFIER_CONTAINER:binding});
  },
};

// Local Wrangler shim: the production named entrypoints remain unchanged.
export { HeldTalosMachine, HoldControl, HoldCoordinator } from '../../workers/machine-held-gate/worker.mjs';
export default { fetch() { return new Response(null, { status: 404 }); } };

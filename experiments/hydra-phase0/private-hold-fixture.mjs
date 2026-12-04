// Local-only wrapper; no part of this fetch surface is packaged for deployment.
import { controlPrivateHold } from './private-hold.mjs';
import { checkpointDispatch } from './barrier-scope.mjs';
export { SessionFence } from './session-fence.mjs';
export default {
  async fetch(request, env) {
    const { op, credential, mapping = 'valid', duration = '200', auth = 'valid', grant = 'grant_fixture' } = await request.json();
    const fixture = { ...env, SPIKE_PRIVATE_HOLD: 'true', SPIKE_BARRIERS: 'true', SPIKE_BARRIER_SCOPED: 'true', SPIKE_BARRIER_SESSION: 'kratos_fixture', SPIKE_BARRIER_GRANT: grant, SPIKE_HOLD_MS: duration,
      HOLD_AUTH: { authorize: async token => auth === 'error' ? Promise.reject(Error()) : token === 'synthetic-allowed' },
      KRATOS_GRANT_BINDINGS: { lookup: async (session, grant) => mapping === 'error' ? Promise.reject(Error()) : mapping === 'foreign' ? { session, grant: 'grant_foreign', provider: 'kratos' } : { session, grant, provider: 'kratos' } },
    };
    const fence = env.SPIKE_FENCES.getByName('kratos_fixture');
    if (op === 'seed') return Response.json(await fence.linkGrant('grant_fixture'));
    if (op === 'arrive') return Response.json(checkpointDispatch(fixture, fixture.SPIKE_BARRIER_SESSION, grant, 'after_commit') === 'private' ? await fence.privateCheckpoint(grant, 'arrive') : 'pass');
    if (op === 'legacy') return Response.json(await fence.barrier('after_commit', 'arrive'));
    if (op === 'legacy-arm') return Response.json(await fence.barrier('after_commit', 'armed'));
    return Response.json(await controlPrivateHold(fixture, op, credential));
  },
};

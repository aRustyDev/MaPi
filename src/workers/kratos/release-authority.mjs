// Private service-binding client for a Hydra release coordinator. The caller
// must obtain all inputs from its trusted grant/session mapping, never from an
// OAuth request. A successful result is only an observation; the coordinator
// must still atomically check its own release fence after this call.
const validScope = scope => scope && ['projectId', 'orgId', 'origin'].every(k => typeof scope[k] === 'string' && scope[k].length > 0) && Number.isSafeInteger(scope.generation) && scope.generation > 0;
const nonempty = value => typeof value === 'string' && value.length > 0;

export async function checkReleaseAuthority(service, binding) {
  const { scope, handle, sessionId, identityId } = binding || {};
  if (!validScope(scope) || typeof handle !== 'string' || !/^[0-9a-f]{64}$/.test(handle) || !nonempty(sessionId) || !nonempty(identityId)) return { status: 'unavailable' };
  try {
    // authenticate must be a private RPC backed by SessionAuthority.authenticate.
    // Its handle is scoped by project, organization, origin and generation.
    const result = await service.authenticate(scope, handle);
    if (result?.status === 'unauthenticated') return { status: 'inactive' };
    if (result?.status !== 'active') return { status: 'unavailable' };
    const session = result.session;
    if (!session || session.active !== true || !nonempty(session.id) || !nonempty(session.identity?.id) || !nonempty(session.expires_at) || !Number.isFinite(Date.parse(session.expires_at))) return { status: 'unavailable' };
    if (session.id !== sessionId || session.identity.id !== identityId || session.identity.state === 'inactive' || Date.parse(session.expires_at) <= Date.now()) return { status: 'inactive' };
    return { status: 'active' };
  } catch {
    return { status: 'unavailable' };
  }
}

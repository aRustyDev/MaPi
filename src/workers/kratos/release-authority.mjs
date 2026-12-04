// Private service-binding client for a Hydra release coordinator. The caller
// must obtain all inputs from its trusted grant/session mapping, never from an
// OAuth request. A successful result is only an observation; the coordinator
// must still atomically check its own release fence after this call.
const validScope = scope => scope && ['projectId', 'orgId', 'origin'].every(k => typeof scope[k] === 'string' && scope[k].length > 0) && Number.isSafeInteger(scope.generation) && scope.generation > 0;
const nonempty = value => typeof value === 'string' && value.length > 0;

// Date.parse normalizes invalid dates and accepts non-RFC3339 input. Validate
// the calendar and timezone before using it to calculate the expiry instant.
function expiryMillis(value) {
  if (typeof value !== 'string') return NaN;
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|[+-]\d{2}:\d{2})$/.exec(value);
  if (!match) return NaN;
  const [, y, m, d, h, min, sec, zone] = match;
  const year = Number(y), month = Number(m), day = Number(d);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  if (year === 0 || month < 1 || month > 12 || day < 1 || day > days[month - 1] || Number(h) > 23 || Number(min) > 59 || Number(sec) > 59) return NaN;
  if (zone !== 'Z' && (Number(zone.slice(1, 3)) > 23 || Number(zone.slice(4, 6)) > 59)) return NaN;
  return Date.parse(value);
}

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
    if (!session || session.active !== true || !nonempty(session.id) || !nonempty(session.identity?.id) || !Number.isFinite(expiryMillis(session.expires_at)) || !['active', 'inactive'].includes(session.identity.state)) return { status: 'unavailable' };
    if (session.id !== sessionId || session.identity.id !== identityId || session.identity.state === 'inactive' || expiryMillis(session.expires_at) <= Date.now()) return { status: 'inactive' };
    return { status: 'active' };
  } catch {
    return { status: 'unavailable' };
  }
}

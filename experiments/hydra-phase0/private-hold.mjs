import { selectedCheckpoint } from './barrier-scope.mjs';

// Named service binding only. The caller provides no scope, grant, phase or
// duration. The authorization service is a separate trusted private binding.
export async function controlPrivateHold(env, action, credential) {
  if (env.SPIKE_PRIVATE_HOLD !== 'true' || env.SPIKE_BARRIERS !== 'true' || env.SPIKE_BARRIER_SCOPED !== 'true') return 'unavailable';
  if (!['arm', 'read', 'release'].includes(action) || typeof credential !== 'string' || credential.length < 1 || credential.length > 1024) return 'unavailable';
  const session = env.SPIKE_BARRIER_SESSION, grant = env.SPIKE_BARRIER_GRANT;
  try {
    if (!selectedCheckpoint(env, session, grant, 'after_commit')) return 'unavailable';
    const duration = Number(env.SPIKE_HOLD_MS);
    if (!Number.isSafeInteger(duration) || duration < 100 || duration > 10000) return 'unavailable';
    if (await env.HOLD_AUTH.authorize(credential, action) !== true) return 'unavailable';
    const mapping = await env.KRATOS_GRANT_BINDINGS.lookup(session, grant);
    if (!mapping || mapping.provider !== 'kratos' || mapping.session !== session || mapping.grant !== grant) return 'unavailable';
    return await env.SPIKE_FENCES.getByName(session).privateHold(action, grant, duration);
  } catch { return 'unavailable'; }
}

// Optional local staging restriction. These values come from private deployment
// configuration, never from the OAuth request or an external barrier caller.
const id = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value);
export function selectedCheckpoint(env, session, grant, phase) {
  if (env.SPIKE_BARRIER_SCOPED !== 'true') return true;
  if (!id(env.SPIKE_BARRIER_SESSION) || !env.SPIKE_BARRIER_SESSION.startsWith('kratos_') || !id(env.SPIKE_BARRIER_GRANT)) {
    throw new Error('private barrier scope unavailable');
  }
  // All other fault barriers are disabled in scoped mode.
  return phase === 'after_commit' && session === env.SPIKE_BARRIER_SESSION && grant === env.SPIKE_BARRIER_GRANT;
}

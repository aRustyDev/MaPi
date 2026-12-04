import { operatorScopeFields, sameOperatorScope } from './operator/scope.mjs';

const aal1Profile = 'kratos-v26.2.0-password-aal1-v1';
const highestProfile = 'kratos-v26.2.0-password-highest-available-v1';
const unavailable = () => ({status: 'unavailable'});
const fallback = () => ({status: 'fallback'});
const digestPattern = /^[0-9a-f]{64}$/;

function fieldsMatch(value, fields) {
  return value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === fields.length && fields.every(field => Object.hasOwn(value, field));
}

// For the two private browser routes which consume only a status. Admission,
// inventory, logout, and release authority continue to use stock Kratos.
export function browserSessionProof(env) {
  const profile = env.KRATOS_SESSION_READ_PROFILE;
  if (profile === undefined || profile === 'off') return undefined;
  const pinnedScope = env.KRATOS_SESSION_SCOPE;
  if (![aal1Profile, highestProfile].includes(profile) || !fieldsMatch(pinnedScope, operatorScopeFields)) return unavailable;
  return async (scope, binding) => {
    if (!sameOperatorScope(scope, pinnedScope)) return unavailable();
    try {
      const proof = await env.KRATOS_COOKIE_DIGEST.verify(scope, binding.cookie);
      if (fieldsMatch(proof, ['status']) && proof.status === 'invalid') return fallback();
      if (!fieldsMatch(proof, ['status', 'digest']) || proof.status !== 'verified' ||
          typeof proof.digest !== 'string' || !digestPattern.test(proof.digest)) return unavailable();
      const tuple = {
        sessionId: binding.sessionId,
        identityId: binding.identityId,
        digest: proof.digest,
      };
      const reader = env.KRATOS_LIVE_SESSION_READER;
      const result = profile === highestProfile ? await reader.readHighestAvailable(scope, tuple) : await reader.read(scope, tuple);
      if (fieldsMatch(result, ['status']) &&
          (result.status === 'fallback' || result.status === 'unauthenticated')) return {status: result.status};
      if (!fieldsMatch(result, ['status', 'expiresAtMs']) || result.status !== 'active' ||
          !Number.isSafeInteger(result.expiresAtMs)) return unavailable();
      return result.expiresAtMs > Date.now()
        ? {status: 'active', expiresAtMs: result.expiresAtMs}
        : {status: 'unauthenticated'};
    } catch { return unavailable(); }
  };
}

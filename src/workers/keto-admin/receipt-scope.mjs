const encoder = new TextEncoder();
const tokenPattern = /^[a-f0-9]{64}$/;
const noncePattern = /^[a-f0-9]{32}$/;
const grantPattern = /^asgn_[A-Za-z0-9_-]{1,128}$/;
const cases = new Set(['primary', 'resolved', 'duplicate', 'unresolved', 'rollback']);
const restartActions = new Set(['restart', 'restart-proof']);
const controlActions = new Set(['observe', 'grant-observe', 'active-grant-observe', ...restartActions,
  'clear-restart', 'arm-create', 'arm-delete', 'fault-proof', 'disarm']);

export function tokenMatches(supplied, expected) {
  return typeof supplied === 'string' && supplied.length === 64 && tokenPattern.test(supplied) &&
    typeof expected === 'string' && expected.length === 64 && tokenPattern.test(expected) &&
    crypto.subtle.timingSafeEqual(encoder.encode(supplied), encoder.encode(expected));
}

export function receiptScope(env) {
  if (env.MAPI_B3_RECEIPT_LIFECYCLE !== '1' || env.MAPI_ADMIN_OWNER_ENABLED !== '1' ||
      env.MAPI_MAINTENANCE === '1') return null;
  const { MAPI_B3_ORIGIN: origin, MAPI_B3_PROJECT: projectId, MAPI_B3_ACTOR: actor, MAPI_B3_TARGET: target } = env;
  const match = typeof origin === 'string' && /^https:\/\/a-([a-f0-9]{32})\.keto-admin\.invalid$/.exec(origin);
  const userPattern = /^user_[A-Za-z0-9_-]{1,128}$/;
  if (!match || match[0] !== origin || typeof projectId !== 'string' || !/^proj_[A-Za-z0-9_-]{1,128}$/.test(projectId) ||
      typeof actor !== 'string' || !userPattern.test(actor) ||
      typeof target !== 'string' || !userPattern.test(target) || actor === target) return null;
  return { origin, projectId, actor, target, run: match[1] };
}

export function receiptCommand(body) {
  if (!body || typeof body !== 'object' || !controlActions.has(body.action)) return null;
  const { action } = body;
  const grantActions = action === 'arm-delete' || action === 'grant-observe';
  const argument = action === 'observe' ? 'scenario' : restartActions.has(action) ? 'nonce' : grantActions ? 'grantId' : null;
  if (Object.keys(body).length !== (argument ? 2 : 1)) return null;
  if (!argument) return { action };
  const value = body[argument];
  if (typeof value !== 'string' || value.trim() !== value ||
      !(argument === 'scenario' ? cases.has(value) : (argument === 'nonce' ? noncePattern : grantPattern).test(value))) return null;
  return { action, [argument]: value };
}

export function receiptFixtureKey(run, scenario) {
  if (typeof run !== 'string' || !noncePattern.test(run) || !cases.has(scenario)) throw Error('Unknown receipt fixture case');
  return `b3-${run}-${scenario}`;
}

export async function sha256(text) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(text))).toHex();
}

import { isDeepStrictEqual } from 'node:util';
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const hex = /^[a-f0-9]{64}$/;
const count = n => Number.isSafeInteger(n) && n >= 0;
function one(value, talos) {
  const keys = talos ? 'alarmScheduled,bootId,changes,revokeCheckpoint,schemaDigest' : 'alarmScheduled,bootId,changes,schemaDigest';
  if (!value || Object.keys(value).sort().join(',') !== keys ||
      typeof value.bootId !== 'string' || !uuid.test(value.bootId) || !count(value.changes) ||
      typeof value.schemaDigest !== 'string' || !hex.test(value.schemaDigest) ||
      typeof value.alarmScheduled !== 'boolean' || (talos && !(value.revokeCheckpoint === null || (count(value.revokeCheckpoint) && value.revokeCheckpoint <= value.changes)))) throw Error('Invalid authority observation');
  return structuredClone(value);
}
export async function observeAuthorities(observe) {
  const rows = await Promise.all([observe(0), observe(1)]);
  if (rows.some(row => !row || Object.keys(row).sort().join(',') !== 'keto,talos')) throw Error('Invalid authority observation');
  const result = { talos: rows.map(row => one(row.talos, true)), keto: rows.map(row => one(row.keto, false)) };
  if (new Set([...result.talos, ...result.keto].map(value => value.bootId)).size !== 4) throw Error('Authority observations are not distinct');
  return result;
}
export function afterRevocation(before, after, fixture) {
  if (fixture !== 0 && fixture !== 1) throw Error('Invalid authority fixture');
  const previous = before.talos[fixture], current = after.talos[fixture];
  if (current.revokeCheckpoint === null || current.revokeCheckpoint <= previous.changes || current.changes !== current.revokeCheckpoint) throw Error('Unexpected Talos revoke effects');
  const adjusted = structuredClone(before);
  adjusted.talos[fixture].changes = current.changes;
  adjusted.talos[fixture].revokeCheckpoint = current.revokeCheckpoint;
  if (!isDeepStrictEqual(adjusted, after)) throw Error('Unexpected authority effects around revoke');
  return adjusted;
}

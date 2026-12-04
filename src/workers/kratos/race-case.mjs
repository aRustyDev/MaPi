import { WorkerEntrypoint } from 'cloudflare:workers';

const fields = ['projectId', 'orgId', 'generation', 'origin', 'objectName', 'schemaId', 'schemaVersion', 'database'];
const text = v => typeof v === 'string' && v.length > 0 && v.length <= 1024;
const uuidish = v => typeof v === 'string' && /^[0-9a-f]{64}$/.test(v);
const equal = (a, b) => {
  if (!uuidish(a) || !uuidish(b)) return false;
  let diff = 0; for (let i = 0; i < 64; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
};
const digest = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))), n => n.toString(16).padStart(2, '0')).join('');
const validScope = s => s && ['projectId', 'orgId', 'origin', 'objectName', 'schemaId', 'database'].every(k => text(s[k])) && Number.isSafeInteger(s.generation) && s.generation > 0 && (typeof s.schemaVersion === 'string' || Number.isSafeInteger(s.schemaVersion));

// Private named binding only. CASE_RECORD.read() selects one independently
// registered synthetic record; it never accepts an identifier from the caller.
export class KratosRaceCase extends WorkerEntrypoint {
  async match(scope, handle, proof) {
    try {
      if (this.env.CASE_MODE !== 'synthetic' || !validScope(scope) || !uuidish(handle) || !text(proof)) return null;
      if (await this.env.CASE_AUTH.authorize(proof, 'match') !== true) return null;
      const record = await this.env.CASE_RECORD.read();
      if (!record || record.synthetic !== true || !validScope(record.scope) || !text(record.sessionId) || !text(record.identityId) || !uuidish(record.handleDigest)) return null;
      if (!fields.every(key => scope[key] === record.scope[key]) || !equal(await digest(handle), record.handleDigest)) return null;
      return { scope: Object.fromEntries(fields.map(key => [key, record.scope[key]])), sessionId: record.sessionId, identityId: record.identityId };
    } catch { return null; }
  }
}
export default { fetch() { return new Response(null, { status: 404 }); } };

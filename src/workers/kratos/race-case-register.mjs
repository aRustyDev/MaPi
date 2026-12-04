import { DurableObject } from 'cloudflare:workers';

const fields = ['projectId', 'orgId', 'generation', 'origin', 'objectName', 'schemaId', 'schemaVersion', 'database'];
const text = v => typeof v === 'string' && v.length > 0 && v.length <= 1024;
const handlePattern = /^[0-9a-f]{64}$/;
const validScope = s => s && ['projectId', 'orgId', 'origin', 'objectName', 'schemaId', 'database'].every(k => text(s[k])) && Number.isSafeInteger(s.generation) && s.generation > 0 && (text(s.schemaVersion) || Number.isSafeInteger(s.schemaVersion));
const canonicalScope = s => Object.fromEntries(fields.map(k => [k, s[k]]));
const sameScope = (a, b) => validScope(a) && validScope(b) && fields.every(k => a[k] === b[k]);
const digest = async v => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v))), n => n.toString(16).padStart(2, '0')).join('');

// Internal only: input.current and scope.current are trusted fixed-case private
// dependencies. No OAuth request or caller chooses the registration scope.
export async function projectVerifiedSyntheticReceipt({ input, scopes, authority }) {
  try {
    const fixed = await scopes.current();
    const receipt = await input.current();
    if (!fixed || fixed.synthetic !== true || !validScope(fixed.scope) || !receipt || !sameScope(fixed.scope, receipt.scope) || typeof receipt.handle !== 'string' || !handlePattern.test(receipt.handle)) return null;
    const observed = await authority.authenticate(fixed.scope, receipt.handle);
    if (observed?.status !== 'active' || observed.session?.active !== true || !text(observed.session.id) || !text(observed.session.identity?.id) || observed.session.identity.state !== 'active') return null;
    const again = await scopes.current();
    if (!again || again.synthetic !== true || !sameScope(fixed.scope, again.scope)) return null;
    return { synthetic: true, scope: canonicalScope(fixed.scope), sessionId: observed.session.id, identityId: observed.session.identity.id, handleDigest: await digest(receipt.handle) };
  } catch { return null; }
}

// One object per qualification package. Receipt and authorization are private
// service bindings; register accepts no caller-selected case data.
export class SyntheticRaceCaseStore extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS synthetic_case (id INTEGER PRIMARY KEY CHECK(id=1), record TEXT NOT NULL)');
  }
  async register(proof) {
    try {
      if (this.env.CASE_MODE !== 'synthetic' || !text(proof) || await this.env.CASE_REGISTER_AUTH.authorize(proof, 'register') !== true) return false;
      const receipt = await this.env.CASE_RECEIPT.current();
      if (!receipt || receipt.synthetic !== true || !validScope(receipt.scope) || !text(receipt.sessionId) || !text(receipt.identityId) || typeof receipt.handleDigest !== 'string' || !handlePattern.test(receipt.handleDigest)) return false;
      const record = JSON.stringify({ synthetic: true, scope: canonicalScope(receipt.scope), sessionId: receipt.sessionId, identityId: receipt.identityId, handleDigest: receipt.handleDigest });
      if (record.length > 12288) return false;
      return this.ctx.storage.transactionSync(() => {
        const existing = this.ctx.storage.sql.exec('SELECT record FROM synthetic_case WHERE id=1').toArray()[0];
        if (existing) return existing.record === record;
        this.ctx.storage.sql.exec('INSERT INTO synthetic_case VALUES (1,?)', record);
        return true;
      });
    } catch { return false; }
  }
  // Expose only to the private fixed-case matcher, never to public traffic.
  read() {
    const row = this.ctx.storage.sql.exec('SELECT record FROM synthetic_case WHERE id=1').toArray()[0];
    return row ? JSON.parse(row.record) : null;
  }
}

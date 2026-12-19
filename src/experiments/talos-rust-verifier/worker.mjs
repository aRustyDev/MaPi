// Synthetic loopback fixture. Never deploy.
import { TalosProject as GoAuthority } from '../../workers/talos/runtime.mjs';
import rustModule from '../../../.mapi/talos-rust-verifier/verifier_bg.wasm';
import { assess_authority_row, initSync, issued_key_id } from '../../../.mapi/talos-rust-verifier/verifier.js';

const networkId = '00000000-0000-0000-0000-000000000000';
const deny = { decision: 'deny' };
const unavailable = { decision: 'unavailable' };
const encoder = new TextEncoder();
let rustExports;

function verifiedKeyId(credential, secret, now) {
  const credentialBytes = encoder.encode(credential);
  const secretBytes = encoder.encode(secret);
  try {
    return issued_key_id(credentialBytes, secretBytes, now);
  } finally {
    credentialBytes.fill(0);
    secretBytes.fill(0);
  }
}

export class TalosProject extends GoAuthority {
  failIssuedRead = false;

  verifyMachineRust(input) {
    const { project, credential } = input ?? {};
    if (typeof project !== 'string' || !project || project !== this.ctx.id.name ||
        typeof credential !== 'string' || !credential || credential.length > 4096) return deny;

    try {
      rustExports ??= initSync({ module: rustModule });
      const secret = this.env.TALOS_HMAC;
      if (typeof secret !== 'string' || !secret) return unavailable;
      const now = Date.now();
      const keyId = verifiedKeyId(credential, secret, now);
      if (keyId === undefined) return deny;

      this.beforeQuery({ statement: 'FROM issued_api_keys' });
      const row = this.ctx.storage.sql.exec(`
        SELECT status, expires_at, CAST(allowed_cidrs AS TEXT) AS allowed_cidrs,
          actor_id, CAST(scopes AS TEXT) AS scopes, created_at, updated_at, last_used_at
        FROM issued_api_keys WHERE nid = ? AND key_id = ?
      `, networkId, keyId).toArray()[0];
      if (!row) return deny;

      const decision = JSON.parse(assess_authority_row(JSON.stringify(row), now));
      if (decision.decision !== 'allow') return decision;
      const generation = row.updated_at;
      const fenced = this.checkMachineGeneration({ project, keyId, generation });
      if (fenced.decision !== 'allow') return fenced;
      return { decision: 'allow', project, keyId, actorId: decision.actorId, scopes: decision.scopes, generation };
    } catch {
      return unavailable;
    }
  }

  beforeQuery({ statement }) {
    if (this.failIssuedRead && /FROM issued_api_keys/i.test(statement)) {
      throw new Error('synthetic issued-key read failure');
    }
  }

  async snapshot() {
    const sql = this.ctx.storage.sql;
    const tables = sql.exec("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name").toArray();
    const rows = tables.map(({ name }) => [name, sql.exec(`SELECT * FROM "${name.replaceAll('"', '""')}"`).toArray()]);
    const alarm = await this.ctx.storage.getAlarm();
    const bytes = new TextEncoder().encode(JSON.stringify({ rows, alarm }));
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  }

  fixtureSet(keyId, field) {
    if (field === 'expired') {
      this.ctx.storage.sql.exec("UPDATE issued_api_keys SET expires_at = '2026-01-01T00:00:00Z' WHERE key_id = ?", keyId);
    } else if (field === 'scopes') {
      this.ctx.storage.sql.exec("UPDATE issued_api_keys SET scopes = '{}' WHERE key_id = ?", keyId);
    } else if (field === 'actor') {
      this.ctx.storage.sql.exec('UPDATE issued_api_keys SET actor_id = NULL WHERE key_id = ?', keyId);
    } else if (field === 'generation') {
      this.ctx.storage.sql.exec("UPDATE issued_api_keys SET updated_at = 'invalid' WHERE key_id = ?", keyId);
    }
  }

  fixtureReadFailure(enabled) {
    this.failIssuedRead = enabled === true;
  }

  fixtureLinearMemory() {
    return {
      go: this.memory?.().byteLength ?? 0,
      rust: rustExports?.memory.buffer.byteLength ?? 0,
    };
  }
}

export default {
  async fetch(request, env) {
    if (request.method !== 'POST' || request.headers.get('Authorization') !== 'Bearer talos-local-only') {
      return new Response(null, { status: 404 });
    }
    const { op, object = 'project-a', input, principal = 'principal-a' } = await request.json();
    if (!['project-a', 'project-b'].includes(object)) return new Response(null, { status: 404 });
    const project = env.PROJECTS.getByName(object);
    try {
      switch (op) {
        case 'verify-go': return Response.json(await project.verifyMachine(input));
        case 'verify-rust': return Response.json(await project.verifyMachineRust(input));
        case 'check-generation': return Response.json(await project.checkMachineGeneration(input));
        case 'issue': return Response.json(await project.handleAuthorizedIssue(input, principal));
        case 'rotate': return Response.json(await project.handleAuthorizedRotation(input, principal));
        case 'revoke': return Response.json(await project.handleAuthorizedRevoke(input, principal));
        case 'rotation-receipt': return Response.json(await project.getAuthorizedRotationReceipt(input.project, principal, input.keyId));
        case 'snapshot': return Response.json(await project.snapshot());
        case 'linear-memory': return Response.json(await project.fixtureLinearMemory());
        case 'set': await project.fixtureSet(input.keyId, input.field); return Response.json(true);
        case 'fault': await project.fixtureReadFailure(input); return Response.json(true);
        default: return new Response(null, { status: 404 });
      }
    } catch {
      return new Response(null, { status: 500 });
    }
  },
};

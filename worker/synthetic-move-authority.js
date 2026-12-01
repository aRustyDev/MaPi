// Synthetic staging authority. Production needs independently administered,
// nonrollback storage and verified writer and archive evidence.
import { DurableObject } from 'cloudflare:workers';

const fields = ['projectId', 'origin', 'sourceObject', 'destinationObject', 'moveId', 'recoveryEpoch', 'sourceVersion', 'destinationVersion'];
const phases = { prepared: ['fenced'], fenced: ['verified', 'aborted'], verified: ['committed', 'aborted'], committed: [], aborted: [] };
const digestPattern = /^[0-9a-f]{64}$/;

function identity(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).sort().join(',') !== [...fields, 'generation'].sort().join(',')) throw Error('Invalid move identity');
  for (const field of fields) {
    const value = input[field];
    if (typeof value !== 'string' || !value || !value.isWellFormed() || /[\u0000-\u001f\u007f]/.test(value) || new TextEncoder().encode(value).length > 1024) throw Error('Invalid move identity');
  }
  if (!Number.isSafeInteger(input.generation) || input.generation < 1 || input.generation >= Number.MAX_SAFE_INTEGER || input.sourceObject === input.destinationObject) throw Error('Invalid move identity');
  return JSON.stringify({ ...Object.fromEntries(fields.map(field => [field, input[field]])), generation: input.generation });
}

function authorize(env, token) {
  const expected = env.MAPI_SYNTHETIC_MOVE_AUTH_TOKEN;
  if (typeof expected !== 'string' || !expected || typeof token !== 'string' || token.length !== expected.length) throw Error('Move authority denied');
  let difference = 0;
  for (let i = 0; i < expected.length; i++) difference |= token.charCodeAt(i) ^ expected.charCodeAt(i);
  if (difference) throw Error('Move authority denied');
}

export class SyntheticMoveAuthority extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS synthetic_move_journal (revision INTEGER PRIMARY KEY, identity TEXT NOT NULL, phase TEXT NOT NULL, evidence TEXT NOT NULL)');
  }

  #assertObject(projectId) {
    if (!this.env.AUTHORITY || this.env.AUTHORITY.idFromName(projectId).toString() !== this.ctx.id.toString()) throw Error('Move authority object mismatch');
  }

  read(token) {
    authorize(this.env, token);
    const records = this.ctx.storage.sql.exec('SELECT revision, identity, phase, evidence FROM synthetic_move_journal ORDER BY revision DESC LIMIT 1').toArray();
    if (!records.length) return null;
    const row = records[0];
    const parsed = JSON.parse(row.identity);
    if (identity(parsed) !== row.identity || !Number.isSafeInteger(row.revision) || row.revision < 0 || !Object.hasOwn(phases, row.phase) || !digestPattern.test(row.evidence)) throw Error('Invalid stored move authority');
    this.#assertObject(parsed.projectId);
    return { revision: row.revision, identity: parsed, phase: row.phase, evidence: row.evidence };
  }

  compareAndSwap(token, expectedRevision, next) {
    authorize(this.env, token);
    if (!Number.isSafeInteger(expectedRevision) || expectedRevision < -1 || !next || typeof next !== 'object' || Array.isArray(next) || Object.keys(next).sort().join(',') !== 'evidence,identity,phase') throw Error('Invalid move transition');
    const encoded = identity(next.identity);
    this.#assertObject(next.identity.projectId);
    if (typeof next.phase !== 'string' || !Object.hasOwn(phases, next.phase) || typeof next.evidence !== 'string' || !digestPattern.test(next.evidence)) throw Error('Invalid move transition');
    return this.ctx.storage.transactionSync(() => {
      const sql = this.ctx.storage.sql;
      const rows = sql.exec('SELECT revision, identity, phase, evidence FROM synthetic_move_journal ORDER BY revision DESC LIMIT 1').toArray();
      const current = rows[0];
      if ((current?.revision ?? -1) !== expectedRevision) throw Error('Move authority head changed');
      if (!current) {
        if (next.phase !== 'prepared') throw Error('Invalid initial move phase');
      } else if (current.identity !== encoded || !phases[current.phase]?.includes(next.phase)) throw Error('Invalid move transition');
      const revision = expectedRevision + 1;
      if (!Number.isSafeInteger(revision)) throw Error('Move revision exhausted');
      sql.exec('INSERT INTO synthetic_move_journal VALUES (?, ?, ?, ?)', revision, encoded, next.phase, next.evidence);
      return { revision, identity: JSON.parse(encoded), phase: next.phase, evidence: next.evidence };
    });
  }
}

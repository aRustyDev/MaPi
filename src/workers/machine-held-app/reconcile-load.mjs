import { constants, realpathSync } from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { createLoadFixture } from './load-fixture.mjs';
import { inspectHolds } from './load-hold-journal.mjs';
import { open } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { matchRecoveryProfile, qualificationDirectory, successorProfile } from './load-qualification.mjs';

const id = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const shapes = { 'grant-pending': 'event,fixture', 'grant-set': 'event,fixture', 'grant-cleared': 'event,fixture', 'issue-request': 'event,fixture,kind,requestId', issued: 'event,fixture,keyId,requestId', revoked: 'event,fixture,keyId' };
const ensure = condition => { if (!condition) throw Error('Private recovery input invalid'); };

async function retry(operation) {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const result = await operation();
      if (result.status < 500 && result.status !== 429) return result;
    } catch { /* Retry transient transport loss with the same intent. */ }
    await wait(200 * (2 ** attempt));
  }
  throw Error('Private recovery transport unavailable');
}

export function parseRecoveryJournal(bytes) {
  const lastNewline = bytes.lastIndexOf(10);
  const torn = bytes.length > 0 && lastNewline !== bytes.length - 1;
  const prefixLength = torn ? lastNewline + 1 : bytes.length;
  const prefix = new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, prefixLength));
  const rows = (torn ? prefix.slice(0, -1) : prefix.trimEnd()).split('\n').map(line => JSON.parse(line));
  return { rows, torn, prefixLength };
}

export async function reconcile(args, { directoryOverride, preflight } = {}) {
  const name = args[3];
  const legacy = args[2] === '--private-retire-legacy-load';
  const profile = args[2] === '--private-retire-successor-load' ? successorProfile : undefined;
  ensure(args.length === 4 && (args[2] === '--private-retire-load' || legacy || profile) && name === basename(name) && /^load-recovery-[a-f0-9-]{36}\.jsonl$/.test(name));
  const directory = directoryOverride ?? qualificationDirectory(profile);
  const journal = await open(resolve(directory, name), constants.O_RDWR | constants.O_APPEND | constants.O_NOFOLLOW);
  try {
    const info = await journal.stat();
    ensure(info.isFile() && (info.mode & 0o777) === 0o600 && info.size < 16 * 1024 * 1024);
    const source = await journal.readFile();
    const { rows, torn, prefixLength } = parseRecoveryJournal(source);
    // Independently authenticate the same active qualification before writes.
    const qualification = await (preflight ?? (() => createLoadFixture({qualificationProfile:profile}).preflight(AbortSignal.timeout(60_000))))();
    ensure(qualification.verified === true);
    if (matchRecoveryProfile(rows[0], profile, qualification, legacy)) rows.shift();
    if (torn) {
      for (const row of rows) {
        ensure(row && typeof row === 'object' && !Array.isArray(row) && typeof row.event === 'string');
        if ('requestId' in row) ensure(typeof row.requestId === 'string');
        if ('keyId' in row) ensure(typeof row.keyId === 'string');
        if (row.event.startsWith('hold-')) {
          ensure(typeof row.keyId === 'string' && id.test(row.keyId));
          if (row.event === 'hold-armed') ensure(typeof row.receipt === 'string' && id.test(row.receipt));
        }
      }
    }
    const holds = inspectHolds(rows);
    if (torn) ensure(!holds.invalid);
    const pending = new Map(), known = new Map(), revoked = new Set(), grants = new Set();
    for (const row of rows) {
      // Invalid hold records block reconciliation but must not prevent recovery
      // of independently journaled grants and keys.
      if (typeof row?.event === 'string' && row.event.startsWith('hold-')) continue;
      ensure(row && typeof row === 'object' && !Array.isArray(row) && [0, 1].includes(row.fixture));
      if (torn) {
        ensure(shapes[row.event] && Object.keys(row).sort().join(',') === shapes[row.event]);
      }
      if (torn && ['grant-set', 'grant-cleared'].includes(row.event)) ensure(grants.has(row.fixture));
      if (row.event === 'grant-pending') grants.add(row.fixture);
      if (row.event === 'grant-cleared') grants.delete(row.fixture);
      if (row.event === 'issue-request') {
        ensure(id.test(row.requestId) && row.kind === 'allowed');
        pending.set(row.requestId, { fixture: row.fixture, kind: row.kind, requestId: row.requestId });
      }
      if (row.event === 'issued') {
        ensure(id.test(row.requestId) && id.test(row.keyId) && pending.get(row.requestId)?.fixture === row.fixture);
        pending.delete(row.requestId);
        known.set(`${row.fixture}:${row.keyId}`, { fixture: row.fixture, keyId: row.keyId });
      }
      if (row.event === 'revoked') {
        const key = `${row.fixture}:${row.keyId}`;
        ensure(id.test(row.keyId) && (!torn || known.has(key)));
        revoked.add(key);
      }
    }
    let attempt;
    if (torn) {
      // An exclusive companion preserves the source, even when a retry is interrupted.
      attempt = await open(resolve(directory, `load-recovery-attempt-${randomUUID()}.jsonl`), constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o600);
      try {
        const attemptInfo = await attempt.stat();
        ensure(attemptInfo.isFile() && (attemptInfo.mode & 0o777) === 0o600);
        await attempt.writeFile(JSON.stringify({ event: 'source', sha256: createHash('sha256').update(source).digest('hex'), prefixLength }) + '\n');
        await attempt.sync();
      } catch (error) { await attempt.close(); throw error; }
    }
    const output = attempt ?? journal;
    try {
      const client = qualification.lifecycleClient;
      let serial = Promise.resolve();
      const record = entry => { serial = serial.then(async () => { await output.write(JSON.stringify(entry) + '\n'); await output.sync(); }); return serial; };
      // Clear permissions before the bulk retirement so keys cannot reach MaPi
      // while the retirement follows the journal.
      for (const fixture of grants) {
        ensure((await retry(() => client.grant(fixture, false))).status === 204);
        await record({ event: 'grant-cleared', fixture });
      }
      for (const input of pending.values()) {
        const replay = await retry(() => client.key('issue', input));
        ensure(replay.status === 201 && id.test(replay.body?.keyId));
        const keyId = replay.body.keyId;
        await record({ event: 'issued', fixture: input.fixture, requestId: input.requestId, keyId });
        known.set(`${input.fixture}:${keyId}`, { fixture: input.fixture, keyId });
      }
      const work = [...known].filter(([key]) => !revoked.has(key)).map(([, input]) => input);
      let cursor = 0, retired = 0, failed = false;
      await Promise.all(Array.from({ length: Math.min(8, work.length) }, async () => {
        while (!failed && cursor < work.length) {
          const input = work[cursor++];
          try {
            const result = await retry(() => client.key('revoke', input));
            ensure([204, 409].includes(result.status));
            await record({ event: 'revoked', ...input });
            retired++;
          } catch { failed = true; }
        }
      }));
      const reconciled = !torn && !failed && retired === work.length && !holds.invalid && holds.unresolved === 0;
      console.log(JSON.stringify({ issued: known.size, previouslyRetired: revoked.size, retired, unresolvedHolds: holds.unresolved, invalidHoldJournal: holds.invalid, tornTail: torn, reconciled }));
      return reconciled;
    } finally { if (attempt) await attempt.close(); }
  } finally { await journal.close(); }
}
function invokedDirectly() {
  if (typeof import.meta.main === 'boolean') return import.meta.main;
  if (!process.argv[1]) return false;
  const entry = resolve(process.argv[1]);
  if (import.meta.url === pathToFileURL(entry).href) return true;
  try { return import.meta.url === pathToFileURL(realpathSync(entry)).href; }
  catch { return false; }
}

if (invokedDirectly()) {
  try { if (!await reconcile(process.argv)) process.exitCode = 1; }
  catch { console.error('Private load recovery incomplete; inspect the protected journal.'); process.exitCode = 1; }
}

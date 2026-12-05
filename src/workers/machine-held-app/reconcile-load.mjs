import { constants } from 'node:fs';
import { createLoadFixture } from './load-fixture.mjs';
import { inspectHolds } from './load-hold-journal.mjs';
import { open } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { matchRecoveryProfile, qualificationDirectory, successorProfile } from './load-qualification.mjs';

const id = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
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

async function main() {
  const name = process.argv[3];
  const legacy = process.argv[2] === '--private-retire-legacy-load';
  const profile = process.argv[2] === '--private-retire-successor-load' ? successorProfile : undefined;
  ensure(process.argv.length === 4 && (process.argv[2] === '--private-retire-load' || legacy || profile) && name === basename(name) && /^load-recovery-[a-f0-9-]{36}\.jsonl$/.test(name));
  const directory = qualificationDirectory(profile);
  const journal = await open(resolve(directory, name), constants.O_RDWR | constants.O_APPEND | constants.O_NOFOLLOW);
  try {
    const info = await journal.stat();
    ensure(info.isFile() && (info.mode & 0o777) === 0o600 && info.size < 16 * 1024 * 1024);
    const rows = (await journal.readFile('utf8')).trimEnd().split('\n').map(line => JSON.parse(line));
    // Independently authenticate the same active qualification before writes.
    const qualification = await createLoadFixture({qualificationProfile:profile}).preflight(AbortSignal.timeout(60_000));
    ensure(qualification.verified === true);
    if (matchRecoveryProfile(rows[0], profile, qualification, legacy)) rows.shift();
    const holds = inspectHolds(rows);
    const pending = new Map(), known = new Map(), revoked = new Set(), grants = new Set();
    for (const row of rows) {
      // Invalid hold records block reconciliation but must not prevent recovery
      // of independently journaled grants and keys.
      if (typeof row?.event === 'string' && row.event.startsWith('hold-')) continue;
      ensure([0, 1].includes(row.fixture));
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
      if (row.event === 'revoked') { ensure(id.test(row.keyId)); revoked.add(`${row.fixture}:${row.keyId}`); }
    }
    const client = qualification.lifecycleClient;
    let serial = Promise.resolve();
    const record = entry => { serial = serial.then(async () => { await journal.write(JSON.stringify(entry) + '\n'); await journal.sync(); }); return serial; };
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
    const reconciled = !failed && retired === work.length && !holds.invalid && holds.unresolved === 0;
    console.log(JSON.stringify({ issued: known.size, previouslyRetired: revoked.size, retired, unresolvedHolds: holds.unresolved, invalidHoldJournal: holds.invalid, reconciled }));
    if (!reconciled) process.exitCode = 1;
  } finally { await journal.close(); }
}
try { await main(); } catch { console.error('Private load recovery incomplete; inspect the protected journal.'); process.exitCode = 1; }

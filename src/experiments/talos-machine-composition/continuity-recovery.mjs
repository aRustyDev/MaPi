// Faults belong after the strict and post-drain samples. Restart the real
// local workerd process, preserving only the disposable SQLite stores.
import { randomUUID } from 'node:crypto';
import { isDeepStrictEqual as equal } from 'node:util';

export class ProbeFailure extends Error {}

export async function recoveryProbe({control, grant, status, snapshot, restart, keys, readAudit}) {
  const trace = randomUUID(), spans = [];
  const check = (ok, reason) => { if (!ok) throw new ProbeFailure(reason); };
  async function observe(role, operation, outcome, run) {
    const start = performance.now();
    const result = await run();
    spans.push({role, operation, outcome, sequence: spans.length + 1,
      elapsedMs: performance.now() - start});
    return result;
  }
  const input = {fixture: 0, kind: 'allowed', requestId: randomUUID()};
  const initial = readAudit();
  let probe;
  try {
    check(await grant(0, true) === 204, 'probe grant');
    // Discard the acknowledgment at the client boundary. The fault driver
    // retains a copy only to assert identity and test the revoked credential.
    await observe('admin','issue','ack-suppressed',async () => {
      probe = (await control('key','issue',input)).body;
      check(probe?.status === 201 && probe.secret && probe.keyId, 'probe issue');
    });
    await observe('admin','retry','settled',async () => {
      const retry = await control('key','issue',input);
      check(retry.status === 201 && retry.body.keyId === probe.keyId && !Object.hasOwn(retry.body,'secret'), 'repeated effect');
    });
    const before = await snapshot();
    await observe('authority','validate','allowed',async () => {
      check(await status(0, probe.secret) === 200, 'initial permission');
    });
    const revoke = await control('key','revoke',{fixture: 0, keyId:probe.keyId});
    check(revoke.status === 204, 'probe revoke');
    await observe('authority','validate','revoked',async () => {
      check(await status(0,probe.secret) === 401, 'pre-restart stale allow');
    });
    // No relay is enabled. Simulate loss of a notification at the local
    // cursor, then recover by independently enumerating committed audit.
    const revoked = readAudit(1);
    await observe('jobs','audit','notification-suppressed',async () => {
      check(revoked.head === initial.head + 2 && revoked.digest !== initial.digest, 'issue/revoke audit count');
    });
    await observe('recovery','restart','interrupted',restart);
    const after = await snapshot();
    await observe('recovery','owner','reconstructed',async () => {
      for (const i of [0,1]) {
        check(before[i].owner.bootId !== after[i].owner.bootId &&
          before[i].owner.schemaDigest === after[i].owner.schemaDigest &&
          before[i].owner.auditEvents === after[i].owner.auditEvents, 'owner restart or audit not confirmed');
      }
    });
    await observe('authority','validate','revoked-after-restart',async () => {
      check(await status(0,probe.secret) === 401 && equal(await snapshot(),after), 'stale dispatch after restart');
    });
    await observe('authority','neighbor','allowed',async () => {
      check(await status(1,keys[1][0]) === 200 && await status(0,keys[0][0]) === 200, 'recovery unavailable');
    });
    await observe('jobs','readback','caught-up',async () => {
      check(equal(readAudit(1),revoked), 'audit missing after restart');
    });
    return { trace, spans, replayedCommands: 1, newAudits: 2, falseAllows: 0,
      pendingLocalReadback: 0, hostedRelay: false };
  } finally {
    check(await grant(0,false) === 204, 'probe grant cleanup');
  }
}

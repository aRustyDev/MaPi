import { isDeepStrictEqual } from 'node:util';
import { randomUUID } from 'node:crypto';
import { open } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as pause } from 'node:timers/promises';
import { heldKeyClient } from './run-admission.mjs';

const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const fixture = 0;
const ensure = condition => { if (!condition) throw Error('Machine audit check failed'); };

async function retry(operation) {
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const result = await operation();
      if (result.status < 500 && result.status !== 429) return result;
    } catch { /* Resolve the same synthetic intent on a retry. */ }
    await pause(200 * (attempt + 1));
  }
  throw Error('Synthetic audit recovery unavailable');
}

export async function runMachineAudit(key, record) {
  const intent = { fixture, kind: 'allowed', requestId: randomUUID() };
  let issuePending = false, rotationPending = false;
  let predecessor, successor;
  const retired = new Set();
  const retire = async (keyId, terminal = false) => {
    if (retired.has(keyId)) return;
    const result = terminal ? await retry(() => key('revoke', { fixture, keyId })) : await key('revoke', { fixture, keyId });
    ensure(result.status === 204 || (terminal && result.status === 409));
    retired.add(keyId);
    await record({ event: 'revoked', fixture, keyId });
  };
  const audit = async (keyId, counts) => {
    const result = await key('audit', { fixture, keyId });
    ensure(result.status === 200 && isDeepStrictEqual(result.body, { status: 200, counts }));
  };
  try {
    await record({ event: 'issue-request', ...intent });
    issuePending = true;
    const issued = await key('issue', intent);
    ensure(issued.status === 201 && uuid.test(issued.body?.keyId ?? ''));
    predecessor = issued.body.keyId;
    await record({ event: 'issued', fixture, requestId: intent.requestId, keyId: predecessor });
    ensure(typeof issued.body.secret === 'string' && issued.body.secret.length > 0);
    await audit(predecessor, { issue: 1, rotate: 0, revoke: 0 });
    const replay = await key('issue', intent);
    ensure(replay.status === 201 && isDeepStrictEqual(replay.body, { status: 201, keyId: predecessor }));
    await audit(predecessor, { issue: 1, rotate: 0, revoke: 0 });
    ensure((await key('audit', { fixture: 1, keyId: predecessor })).status === 404);
    ensure((await key('audit', { fixture, keyId: 'invalid-id' })).status === 400);
    await record({ event: 'rotate-pending', fixture, keyId: predecessor });
    rotationPending = true;
    const rotated = await key('rotate', { fixture, keyId: predecessor });
    ensure(rotated.status === 201 && uuid.test(rotated.body?.keyId ?? '') && rotated.body.keyId !== predecessor);
    successor = rotated.body.keyId;
    await record({ event: 'rotated', fixture, keyId: predecessor, successor });
    ensure(typeof rotated.body.secret === 'string' && rotated.body.secret.length > 0);
    await audit(predecessor, { issue: 1, rotate: 1, revoke: 0 });
    await retire(successor);
    await audit(successor, { issue: 0, rotate: 1, revoke: 1 });
  } finally {
    if (issuePending) {
      let cleanupIncomplete = false;
      const attempt = async operation => {
        try { await operation(); }
        catch { cleanupIncomplete = true; }
      };
      if (!predecessor) await attempt(async () => {
        const replay = await retry(() => key('issue', intent));
        ensure(replay.status === 201 && uuid.test(replay.body?.keyId ?? ''));
        predecessor = replay.body.keyId;
        await record({ event: 'issued', fixture, requestId: intent.requestId, keyId: predecessor });
      });
      // Terminate the predecessor before asking for a possibly lost receipt.
      if (predecessor) await attempt(() => retire(predecessor, true));
      if (rotationPending && retired.has(predecessor) && !successor) await attempt(async () => {
        const receipt = await retry(() => key('rotationReceipt', { fixture, keyId: predecessor }));
        if (receipt.status === 404 && isDeepStrictEqual(receipt.body, { status: 404 })) return;
        ensure(receipt.status === 200 && uuid.test(receipt.body?.keyId ?? '') && receipt.body.keyId !== predecessor);
        successor = receipt.body.keyId;
        await record({ event: 'rotated', fixture, keyId: predecessor, successor });
      });
      if (successor) await attempt(() => retire(successor, true));
      if (cleanupIncomplete) throw Error('Synthetic audit cleanup incomplete');
      await record({ event: 'retirement-confirmed' });
    }
  }
  return { auditCounts: { issue: 1, rotate: 1, revoke: 1 }, redactedIssueReplays: 1, rejectedAuditReads: 2, retired: true };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    ensure(process.argv.length === 3 && process.argv[2] === '--private-held-audit');
    const directory = resolve('.mapi/machine-held-private');
    const key = await heldKeyClient(directory);
    const journal = await open(resolve(directory, 'machine-audit-recovery-' + randomUUID() + '.jsonl'), 'wx', 0o600);
    try {
      const record = async entry => { await journal.write(JSON.stringify(entry) + '\n'); await journal.sync(); };
      console.log(JSON.stringify(await runMachineAudit(key, record)));
    } finally { await journal.close(); }
  } catch {
    console.error('Private machine audit did not finish. Check the protected recovery journal.');
    process.exitCode = 1;
  }
}

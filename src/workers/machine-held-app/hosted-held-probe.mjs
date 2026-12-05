import { setTimeout as sleep } from 'node:timers/promises';

const receiptId = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;

// The caller supplies a separately issued, journaled disposable key and adapters
// bound to the verified successor. No target, credential, or journal is opened here.
// machine(project, secret, signal) returns {status, bytes}; hold(operation,
// {fixture, keyId|receipt}, signal) and key('revoke', input, signal) return
// {status, body}. successCount(project) counts ordinary scheduled successes.
// journalRetired({fixture,keyId}, signal) must durably record retirement;
// recordHold(entry, signal) must sync hold-intent, hold-armed and hold-done
// before the next operation. Unfinished intents remain available to recovery.
export function createHostedHeldProbe({ client, successCount, journalRetired, recordHold, offering, progress = () => {}, timeoutMs = 18000, cleanupTimeoutMs = 8000, pollMs = 50, concurrency = 2 }) {
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 2 || !Number.isInteger(timeoutMs) || timeoutMs < 1 || !Number.isInteger(cleanupTimeoutMs) || cleanupTimeoutMs < 1 || !Number.isInteger(pollMs) || pollMs < 1) throw Error('Invalid probe configuration');
  let active = 0;
  const activeProjects = new Set();
  return async function probe(fixture, key, signal) {
    if (![0, 1].includes(fixture) || !key || typeof key.keyId !== 'string' || !key.keyId || typeof key.secret !== 'string' || !key.secret || active >= concurrency || activeProjects.has(fixture)) return { passed: false, failedAt: 'admission', cleanup: false };
    active++;
    activeProjects.add(fixture);
    let step = 'intent', receipt, pending, heldController, intent = false, armRecorded = false, retired = false, recorded = false, released = false, done = false, finishing, failedAt = null, cleanup = false;
    const runSignal = signal ? AbortSignal.any([signal, AbortSignal.timeout(timeoutMs)]) : AbortSignal.timeout(timeoutMs);
    const require = ok => { if (!ok) throw Error('Probe failed'); };
    // Race even an adapter that fails to honor its signal; the adapter must still
    // abort its underlying I/O to avoid subsequent mutations after timeout.
    const call = (fn, s) => new Promise((resolve, reject) => {
      if (s.aborted) return reject(Error('Aborted'));
      const abort = () => reject(Error('Aborted'));
      s.addEventListener('abort', abort, { once: true });
      Promise.resolve().then(() => { if (s.aborted) throw Error('Aborted'); return fn(); }).then(resolve, reject).finally(() => s.removeEventListener('abort', abort));
    });
    const hold = (op, input, s) => call(() => client.hold(op, input, s), s);
    const keyCall = s => call(() => client.key('revoke', { fixture, keyId: key.keyId }, s), s);
    const observe = s => hold('observe', { fixture, receipt }, s);
    const empty = response => response?.status === 401 && response.bytes === 0;
    const journal = (event, s) => call(() => recordHold({ event, fixture, keyId: key.keyId, ...(event === 'hold-armed' ? { receipt } : {}) }, s), s);
    const finish = s => finishing ??= journal('hold-done', s);
    const waitDone = async s => {
      while (true) {
        const state = await observe(s);
        require(state.status === 200 && ['released', 'done'].includes(state.body?.state));
        if (state.body.state === 'done') return;
        await sleep(pollMs, undefined, { signal: s });
      }
    };
    try {
      require(offering());
      intent = true;
      await journal('hold-intent', runSignal);
      step = 'arm';
      require(offering());
      const arm = await hold('arm', { fixture, keyId: key.keyId }, runSignal);
      require(arm.status === 200 && arm.body?.state === 'armed' && typeof arm.body.receipt === 'string' && receiptId.test(arm.body.receipt));
      receipt = arm.body.receipt;
      step = 'record-arm';
      await journal('hold-armed', runSignal);
      armRecorded = true;
      require(offering());
      // The held request must survive qualification cancellation long enough to
      // retire the key, release it, and receive the request's actual denial.
      heldController = new AbortController();
      const heldSignal = AbortSignal.any([heldController.signal, AbortSignal.timeout(timeoutMs + cleanupTimeoutMs)]);
      pending = call(() => client.machine(fixture, key.secret, heldSignal), heldSignal).catch(() => null);
      step = 'park';
      while (true) {
        const state = await observe(runSignal);
        require(state.status === 200 && ['armed', 'held'].includes(state.body?.state) && offering());
        if (state.body.state === 'held') break;
        await sleep(pollMs, undefined, { signal: runSignal });
      }
      progress(fixture, 'held');
      step = 'traffic';
      const baseline = successCount(fixture);
      while (successCount(fixture) <= baseline) {
        require(offering());
        await sleep(pollMs, undefined, { signal: runSignal });
      }
      const parked = await observe(runSignal);
      require(offering() && parked.status === 200 && parked.body?.state === 'held');
      progress(fixture, 'overlap');
      step = 'revoke';
      require((await keyCall(runSignal)).status === 204);
      retired = true;
      progress(fixture, 'revoked');
      step = 'fresh';
      // Dispatch immediately after acknowledgment, before journal I/O or polling.
      require(offering());
      require(empty(await call(() => client.machine(fixture, key.secret, runSignal), runSignal)));
      progress(fixture, 'fresh-denied');
      const stillHeld = await observe(runSignal);
      require(offering() && stillHeld.status === 200 && stillHeld.body?.state === 'held');
      step = 'journal';
      await call(() => journalRetired({ fixture, keyId: key.keyId }, runSignal), runSignal);
      recorded = true;
      step = 'release';
      require(offering());
      const release = await hold('release', { fixture, receipt }, runSignal);
      require(release.status === 200 && release.body?.state === 'released');
      released = true;
      step = 'stale';
      require(empty(await call(() => pending, runSignal)) && offering());
      progress(fixture, 'stale-denied');
      await waitDone(runSignal);
      require(offering());
      done = true;
      step = 'finish';
      await finish(runSignal);
      step = 'complete';
    } catch { failedAt = step; }
    finally {
      const cleanupSignal = AbortSignal.timeout(cleanupTimeoutMs);
      try {
        if (!retired) retired = [204, 409].includes((await keyCall(cleanupSignal)).status);
        if (retired && !recorded) {
          await call(() => journalRetired({ fixture, keyId: key.keyId }, cleanupSignal), cleanupSignal);
          recorded = true;
        }
        if (receipt && retired && recorded && !released) {
          const state = await observe(cleanupSignal);
          if (state.status === 200 && state.body?.state === 'held') {
            const release = await hold('release', { fixture, receipt }, cleanupSignal);
            released = release.status === 200 && release.body?.state === 'released';
          } else if (state.status === 200 && state.body?.state === 'done') released = true;
          else released = state.status === 200 && state.body?.state === 'released';
        }
        if (receipt && released && !done) {
          await waitDone(cleanupSignal);
          // Coordinator completion precedes the final Talos generation RPC.
          require(pending && empty(await call(() => pending, cleanupSignal)));
          done = true;
        }
        if (done && armRecorded) await finish(cleanupSignal);
        cleanup = retired && recorded && (!intent || (armRecorded && released && done));
      } catch { cleanup = false; }
      heldController?.abort();
      active--;
      activeProjects.delete(fixture);
    }
    return { passed: step === 'complete' && !failedAt && cleanup, failedAt: failedAt ?? (cleanup ? null : 'cleanup'), cleanup };
  };
}

import { setTimeout as delay } from 'node:timers/promises';

// Local-only held probe. Results contain fixed labels and counts, never fixture
// identifiers, receipts, keys, credentials, or upstream error text.
export async function runCapacityHeldProbe(client, fixture, key, { offering, successCount, pause = delay }) {
  let step = 'arm', receipt, pending, retired = false, released = false;
  let error = null, cleanup = true;
  const require = (ok) => { if (!ok) throw Error('probe failed'); };
  const emptyDenial = response => response?.status === 401 && response.bytes === 0;
  try {
    require(offering());
    const arm = await client.hold('arm', { fixture, keyId: key.keyId });
    require(arm.status === 200 && arm.body?.state === 'armed' && typeof arm.body.receipt === 'string');
    receipt = arm.body.receipt;
    pending = client.machine(fixture, key.secret).catch(() => null);
    step = 'park';
    let parked = false;
    for (let i = 0; i < 80 && offering(); i++) {
      const observation = await client.hold('observe', { fixture, receipt });
      require(observation.status === 200 && ['armed', 'held'].includes(observation.body?.state));
      if (observation.body.state === 'held') { parked = true; break; }
      await pause(50);
    }
    require(parked && offering());
    step = 'traffic';
    const baseline = successCount(fixture);
    for (let i = 0; i < 80 && offering() && successCount(fixture) <= baseline; i++) await pause(50);
    require(offering() && successCount(fixture) > baseline);
    const trafficHold = await client.hold('observe', { fixture, receipt });
    require(trafficHold.status === 200 && trafficHold.body?.state === 'held');
    step = 'revoke';
    require((await client.key('revoke', { fixture, keyId: key.keyId })).status === 204);
    retired = true;
    require(offering());
    step = 'fresh';
    require(emptyDenial(await client.machine(fixture, key.secret)));
    const freshHold = await client.hold('observe', { fixture, receipt });
    require(offering() && freshHold.status === 200 && freshHold.body?.state === 'held');
    step = 'release';
    const release = await client.hold('release', { fixture, receipt });
    require(release.status === 200 && release.body?.state === 'released');
    released = true;
    require(emptyDenial(await pending) && offering());
    const done = await client.hold('observe', { fixture, receipt });
    require(done.status === 200 && done.body?.state === 'done');
    step = 'complete';
  } catch { error = step; }
  finally {
    if (!retired) {
      try { retired = [204, 409].includes((await client.key('revoke', { fixture, keyId: key.keyId })).status); }
      catch { retired = false; }
    }
    if (receipt && !released && retired) {
      try {
        const state = await client.hold('observe', { fixture, receipt });
        if (state.status === 200 && state.body?.state === 'held') {
          const result = await client.hold('release', { fixture, receipt });
          released = result.status === 200 && result.body?.state === 'released';
        } else released = state.status === 200 && ['done', 'released'].includes(state.body?.state);
      } catch { released = false; }
    }
    if (pending) await pending;
    cleanup = retired && (!receipt || released);
  }
  return { passed: step === 'complete' && !error && cleanup, failedAt: error, cleanup };
}

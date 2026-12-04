import { randomUUID } from 'node:crypto';
import { constants } from 'node:fs';
import { open } from 'node:fs/promises';
import { request } from 'node:http';
import { resolve } from 'node:path';
import { isDeepStrictEqual, parseEnv } from 'node:util';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { observeAuthorities, afterRevocation } from './authority-observation.mjs';

const projects = [0, 1];
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const hex = /^[a-f0-9]{64}$/;
const count = n => Number.isSafeInteger(n) && n >= 0;
const ensure = (condition, label) => { if (!condition) throw new Error(label); };

function evidence(sample, owner = false) {
  ensure(typeof sample?.bootId === 'string' && uuid.test(sample.bootId) && count(sample.changes) &&
    typeof sample.schemaDigest === 'string' && hex.test(sample.schemaDigest), 'Invalid SQLite observation');
  const { bootId, changes, schemaDigest, handlerStarts, auditEvents } = sample;
  if (!owner) return { bootId, changes, schemaDigest };
  ensure(count(handlerStarts) && count(auditEvents), 'Invalid owner observation');
  return { bootId, changes, schemaDigest, handlerStarts, auditEvents };
}

// This fixture observes the two MaPi owners and registry. Authorized fixture
// mutations and the hold coordinator are outside the measured stores.
export async function runHeldAdmission(client, pause = delay, record = async () => {}, observeAuthority) {
  if (observeAuthority !== undefined && typeof observeAuthority !== 'function') throw Error('Invalid authority observer');
  let authorityReady = false;
  const issued = new Map();
  const unresolved = new Map();
  const grants = new Set();
  let pending, outagePending;
  async function snapshots() {
    const samples = await Promise.all(projects.map(index => client.evidence(index)));
    const registry = evidence(samples[0]?.registry);
    ensure(isDeepStrictEqual(registry, evidence(samples[1]?.registry)), 'Registry changed during observation');
    return { registry, owners: samples.map(sample => evidence(sample?.owner, true)),
      ...(authorityReady ? { authorities: await observeAuthorities(observeAuthority) } : {}) };
  }
  async function sameEffects(expected) {
    ensure(isDeepStrictEqual(expected, await snapshots()), 'Unexpected handler starts or SQLite effects');
  }
  function storeKey(result, fixture) {
    const keyId = result.body?.keyId;
    ensure(result.status === 201 && typeof keyId === 'string' && uuid.test(keyId), 'Fixture issue did not return a key ID');
    issued.set(fixture + ':' + keyId, { fixture, keyId });
    return keyId;
  }
  async function issue(fixture, kind) {
    const requestId = randomUUID();
    const input = { fixture, kind, requestId };
    await record({ event: 'issue-request', ...input });
    unresolved.set(requestId, input);
    const result = await client.key('issue', input);
    const keyId = storeKey(result, fixture);
    await record({ event: 'issued', fixture, requestId, keyId });
    unresolved.delete(requestId);
    const secret = result.body.secret;
    ensure(typeof secret === 'string' && /^[A-Za-z0-9_-]{1,4096}$/.test(secret), 'Fixture issue did not return a usable new key');
    return { keyId, secret };
  }

  // Check both owners before writing, then initialize both Talos project stores
  // before running the foreign verification cases.
  await snapshots();
  let failure;
  try {
    const keys = [];
    for (const fixture of projects) {
      await record({ event: 'grant-pending', fixture });
      grants.add(fixture);
      ensure(await client.grant(fixture, true) === 204, 'Fixture permission grant failed');
      await record({ event: 'grant-set', fixture });
      keys.push({ main: await issue(fixture, 'allowed'), limited: await issue(fixture, 'wrong-scope'), ungranted: await issue(fixture, 'ungranted') });
    }
    authorityReady = Boolean(observeAuthority);
    for (const fixture of projects) {
      const { main, limited, ungranted } = keys[fixture];
      for (const [label, key, status, headers] of [
        ['same-project allow', main.secret, 200], ['missing key', null, 401], ['invalid key', 'synthetic-invalid', 401],
        ['mixed credentials', main.secret, 400, { cookie: 'synthetic=marker' }], ['foreign project', keys[1 - fixture].main.secret, 401],
        ['wrong key scope', limited.secret, 403], ['ungranted identity', ungranted.secret, 403],
      ]) {
        const expected = await snapshots();
        ensure(await client.machine(fixture, key, headers) === status, 'Unexpected status for ' + label);
        if (status === 200) expected.owners[fixture].handlerStarts++;
        await sameEffects(expected);
      }

      if (client.outage) for (const kind of ['talos','keto']) {
        const expected = await snapshots();
        const armed = await client.outage('arm', {fixture, kind});
        ensure(armed.status === 200 && typeof armed.body?.receipt === 'string' && uuid.test(armed.body.receipt), 'Outage could not be armed');
        outagePending = {fixture, receipt:armed.body.receipt};
        ensure(await client.machine(fixture, main.secret) === 503, 'Dependency outage did not return unavailable');
        const observed = await client.outage('observe', outagePending);
        ensure(observed.status === 200 && observed.body?.hits === 1, 'Outage receipt was not hit exactly once');
        const cleared = await client.outage('clear', outagePending);
        ensure(cleared.status === 200 && cleared.body?.state === 'cleared', 'Outage could not be cleared');
        outagePending = undefined;
        await sameEffects(expected);
        ensure(await client.machine(fixture, main.secret) === 200, 'Cleared dependency did not recover');
        expected.owners[fixture].handlerStarts++;
        await sameEffects(expected);
      }
      const before = await snapshots();
      const arm = await client.hold('arm', { fixture, keyId: main.keyId });
      ensure(arm.status === 200 && arm.body?.state === 'armed' && typeof arm.body.receipt === 'string' && uuid.test(arm.body.receipt), 'Hold did not arm');
      const control = { fixture, receipt: arm.body.receipt };
      pending = { control, keyId: main.keyId, response: client.machine(fixture, main.secret).catch(() => null) };
      let held = false;
      for (let attempt = 0; attempt < 50; attempt++) {
        const observed = await client.hold('observe', control);
        ensure(observed.status === 200 && ['armed', 'held'].includes(observed.body?.state), 'Hold observation failed');
        if (observed.body.state === 'held') { held = true; break; }
        await pause(100);
      }
      ensure(held, 'Owner did not reach the bounded generation hold');
      if (authorityReady) await sameEffects(before);
      ensure((await client.key('revoke', { fixture, keyId: main.keyId })).status === 204, 'Talos revoke did not acknowledge');
      issued.delete(fixture + ':' + main.keyId);
      // The first fresh request finishes while the older request is still held.
      ensure(await client.machine(fixture, main.secret) === 401, 'First fresh request did not deny after revoke');
      await record({ event: 'revoked', fixture, keyId: main.keyId });
      const release = await client.hold('release', control);
      ensure(release.status === 200 && release.body?.state === 'released', 'Held request could not be released');
      ensure(await pending.response === 401, 'Released stale-generation request did not deny');
      const done = await client.hold('observe', control);
      ensure(done.status === 200 && done.body?.state === 'done', 'Held request did not complete its rendezvous');
      pending = undefined;
      if (authorityReady) {
        const observed = await snapshots();
        before.authorities = afterRevocation(before.authorities, observed.authorities, fixture);
        ensure(isDeepStrictEqual(before, observed), 'Unexpected effects around revoke');
      }
      await sameEffects(before);
      for (let probe = 0; probe < 3; probe++) {
        ensure(await client.machine(fixture, main.secret) === 401, 'Follow-up request did not deny after revoke');
        await sameEffects(before);
      }
    }
  } catch (error) { failure = error; }
  finally {
    let cleanupFailed = false;
    if (outagePending) { try { const result=await client.outage('clear',outagePending); if(result.status!==200) cleanupFailed=true; } catch { cleanupFailed=true; } }
    for (const input of unresolved.values()) {
      try { const keyId = storeKey(await client.key('issue', input), input.fixture); await record({ event: 'issued', fixture: input.fixture, requestId: input.requestId, keyId }); } catch { cleanupFailed = true; }
    }
    for (const [id, input] of issued) {
      try {
        ensure([204, 409].includes((await client.key('revoke', input)).status), 'Fixture retirement failed');
        issued.delete(id);
        await record({ event: 'revoked', ...input });
      } catch { cleanupFailed = true; }
    }
    // On failure release only after confirmed retirement of the held key.
    if (pending && !issued.has(pending.control.fixture + ':' + pending.keyId)) {
      try {
        const state = await client.hold('observe', pending.control);
        if (state.status === 200 && state.body?.state === 'held') {
          const release = await client.hold('release', pending.control);
          ensure(release.status === 200 && release.body?.state === 'released', 'Fixture release failed');
        }
      } catch { cleanupFailed = true; }
    }
    if (pending) await pending.response;
    for (const fixture of grants) {
      try { ensure(await client.grant(fixture, false) === 204, 'Fixture permission cleanup failed'); await record({ event: 'grant-cleared', fixture }); }
      catch { cleanupFailed = true; }
    }
    if (cleanupFailed) throw new Error('Fixture cleanup incomplete', { cause: failure });
    if (failure) throw failure;
  }
  return { projects: 2, allowed: 2, deniedBeforeRevoke: 12, freshDeniedAfterRevoke: 8, heldDeniedAfterRevoke: 2,
    ...(client.outage ? { injectedDependencyFailures: 4 } : {}), measuredStores: ['mapi-owners', 'mapi-registry', ...(observeAuthority ? ['talos-projects', 'keto-graphs'] : [])],
    ...(observeAuthority ? { authorityEvidence: { projects: 2, rejectedSQLiteChanges: 0, alarmScheduledStable: true, bootAndSchemaStable: true } } : {}), rejectedHandlerStarts: 0, rejectedSQLiteChanges: 0, rejectedAuditEvents: 0 };
}

async function relayToken(directory, filename, name) {
  const file = await open(resolve(directory, filename), constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    const info = await file.stat();
    ensure(info.isFile() && (info.mode & 0o777) === 0o600 && info.size <= 8192, 'Unprotected fixture relay input');
    const value = parseEnv(await file.readFile('utf8'))[name];
    ensure(typeof value === 'string' && hex.test(value), 'Missing fixture relay token');
    return value;
  } finally { await file.close(); }
}

function loopback(port, path, headers, input) {
  const payload = input === undefined ? undefined : JSON.stringify(input);
  return new Promise((accept, reject) => {
    const req = request({ hostname: '127.0.0.1', port, path, method: payload === undefined ? 'GET' : 'POST',
      agent: false, signal: AbortSignal.timeout(25_000),
      headers: { ...headers, ...(payload === undefined ? {} : { 'content-type': 'application/json' }) } }, res => {
      const chunks = [];
      let bytes = 0;
      res.on('data', chunk => {
        bytes += chunk.length;
        if (bytes > 8192) res.destroy(new Error('Invalid fixture relay response'));
        else chunks.push(chunk);
      });
      res.on('error', reject);
      res.on('end', () => {
        let body;
        try { if (bytes) body = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
        catch { reject(new Error('Invalid fixture relay response')); return; }
        accept({ status: res.statusCode, body, bytes });
      });
    });
    req.on('error', reject);
    req.end(payload);
  });
}

export function machineStatus(result) {
  if (result.status === 200) ensure(isDeepStrictEqual(result.body, { ready: true }), 'Machine handler returned an unexpected response');
  else ensure(result.bytes === 0, 'Machine denial returned a response body');
  return result.status;
}

export async function heldKeyClient(directory) {
  const token = await relayToken(directory, 'talos-loopback.env', 'TALOS_FIXTURE_LOOPBACK_TOKEN');
  return (operation, input) => loopback(8795, '/' + operation, { authorization: 'Bearer ' + token }, input);
}

export async function hostedClient(directory, includeOutage = false) {
  const [app, hold, key, keto] = await Promise.all([
    relayToken(directory, 'relay.env', 'HELD_APP_LOOPBACK_TOKEN'),
    relayToken(directory, 'hold-loopback.env', 'HOLD_LOOPBACK_TOKEN'),
    heldKeyClient(directory),
    relayToken(directory, 'keto-loopback.env', 'KETO_FIXTURE_GATE'),
  ]);
  const outage = includeOutage ? await relayToken(directory, 'outage-loopback.env', 'OUTAGE_LOOPBACK_TOKEN') : null;
  const appHeaders = { 'x-fixture-gate': app };
  const projectPath = (index, path) => '/' + 'ab'[index] + path;
  return {
    async evidence(index) {
      const result = await loopback(8788, projectPath(index, '/evidence'), appHeaders);
      ensure(result.status === 200, 'Held app evidence relay unavailable');
      return result.body;
    },
    async machine(index, credential, extra) {
      const result = await loopback(8788, projectPath(index, '/_mapi/machine/project/status'), {
        ...appHeaders, ...extra, ...(credential === null ? {} : { authorization: 'Bearer ' + credential }),
      });
      return machineStatus(result);
    },
    ...(outage ? { outage: (operation,input) => loopback(8797, '/' + operation, {authorization:'Bearer ' + outage}, input) } : {}),
    key,
    hold: (operation, input) => loopback(8794, '/' + operation, { authorization: 'Bearer ' + hold }, input),
    async grant(index, grant) { return (await loopback(8796, '/fixture/grant', { 'x-fixture-gate': keto }, { index, grant })).status; },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    ensure(process.argv.length === 3 && ['--private-held-staging','--private-held-outage'].includes(process.argv[2]), 'Explicit held staging target required');
    const directory = resolve('.mapi/machine-held-private');
    const client = await hostedClient(directory, process.argv[2] === '--private-held-outage');
    const journal = await open(resolve(directory, 'admission-recovery-' + randomUUID() + '.jsonl'), 'wx', 0o600);
    try {
      const record = async entry => { await journal.write(JSON.stringify(entry) + '\n'); await journal.sync(); };
      console.log(JSON.stringify(await runHeldAdmission(client, delay, record)));
    } finally { await journal.close(); }
  } catch (error) {
    // Keep credentials, project IDs, receipts and relay responses out of output.
    console.error(error?.message === 'Fixture cleanup incomplete' ? 'Held admission run failed and fixture cleanup needs reconciliation.' : 'Held admission run failed. Check the private relay diagnostics.');
    process.exitCode = 1;
  }
}

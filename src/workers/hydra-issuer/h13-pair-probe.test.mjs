import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const probe = fileURLToPath(new URL("h13-pair-probe.mjs", import.meta.url));

test("H13 requires the reviewed source before loading either adapter", async () => {
  const root = await mkdtemp(join(tmpdir(), "h13-source-"));
  function reject(args, reason) {
    const result = spawnSync(process.execPath, [probe, ...args], { encoding: "utf8", timeout: 10000 });
    assert.ifError(result.error);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
    assert.match(result.stderr, reason);
  }
  try {
    reject([], /pass a checkout/);
    reject([root], /ENOENT/);
    const dir = join(root, "src/workers/hydra-issuer");
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, "worker.js"), "throw Error('unexpected execution');");
    reject([root], /unreviewed src\/workers\/hydra-issuer\/worker\.js/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

import { attribution, boundary, replyEvidence, unavailableByBoundary } from './h13-attribution.mjs';

test('H13 cannot distinguish an interrupted reply from an issuer deadline using a Session result', () => {
  const row = { registry:1, owner:1, session:'active', result:'unavailable' };
  for (const fault of ['lost','issuer-deadline']) assert.equal(boundary({...row,fault}), 'reply-unconfirmed');
  assert.throws(() => boundary({...row,registry:0}));
  assert.throws(() => boundary({...row,result:'inactive'}));
});

test('H13 rejects lost, crossed and duplicate observations and any credential escape', () => {
  const rows = Array.from({length:8},(_,lane) => {
    const phase = lane ? 'reuse' : 'post_commit';
    const call = {registry:1,owner:1,session:'active',result:'active'};
    const stages = [{...call,phase,slot:lane ? 2 * lane : 1,result:'unavailable'}];
    if (!lane) stages.unshift({...call,phase:'initial',slot:0});
    return {lane,phase,stages,status:503,released:0,quarantined:1};
  });
  assert.deepEqual(attribution(rows.toReversed()), {active:1,'reply-unconfirmed':8});
  for (const mutate of [
    copy => copy.pop(), copy => { copy[2] = copy[1]; },
    copy => { copy[0].stages[1].slot = 2; }, copy => { copy[1].released = 1; },
    copy => { copy[2].stages[0].phase = 'initial'; }, copy => { copy[4].status = 400; },
  ]) {
    const changed = structuredClone(rows);
    mutate(changed);
    assert.throws(() => attribution(changed));
  }
});

test('only observed transport settlement splits an unconfirmed local reply', () => {
  const row = {registry:1,owner:1,session:'active',result:'unavailable'};
  assert.deepEqual(replyEvidence([{...row,settlement:'pending',fault:'lost'},
    {...row,settlement:'rejected',fault:'issuer-deadline'}]), {pending:1,rejected:1});
  for (const settlement of [undefined,'fulfilled','not-called','other'])
    assert.throws(() => replyEvidence([{...row,settlement}]));
  assert.throws(() => replyEvidence([{...row,result:'active',settlement:'pending'}]));
});

test('unavailable counts use one terminal response per validated lane', () => {
  const cases = [
    {registry:1,owner:1,session:'active',result:'unavailable'},
    {registry:0,owner:0,session:'not_called',result:'unavailable'},
    {registry:1,owner:0,session:'unavailable',result:'unavailable'},
    {registry:1,owner:1,session:'unavailable',result:'unavailable'},
    {registry:1,owner:1,session:'inactive',result:'inactive'},
    {registry:1,owner:1,session:'active',result:'unavailable'},
    {registry:1,owner:1,session:'active',result:'active'},
    {registry:1,owner:1,session:'active',result:'unavailable'},
  ];
  const rows = cases.map((terminal,lane) => {
    const phase = lane ? 'reuse' : 'post_commit';
    const stages = [{...terminal,phase,slot:lane ? lane*2 : 1}];
    if (!lane) stages.unshift({registry:1,owner:1,session:'active',result:'active',phase:'initial',slot:0});
    return {lane,phase,stages,status:lane === 4 ? 400 : 503,released:0,quarantined:1};
  });
  assert.deepEqual(unavailableByBoundary(rows), {'reply-unconfirmed':3,'no-session-call':1,
    'registry-unavailable':1,'owner-path-unavailable':1,active:1});
  // Ignore the injected fault label. Require the observed negative
  // acknowledgement before attributing a 503 to the quarantine boundary.
  rows[6].fault = 'quarantine';
  assert.equal(unavailableByBoundary(rows).active, 1);
  rows[6].quarantineAcknowledged = false;
  rows[6].fault = 'unknown';
  rows[1].quarantineAcknowledged = false;
  assert.deepEqual(unavailableByBoundary(rows), {'reply-unconfirmed':3,'no-session-call':1,
    'registry-unavailable':1,'owner-path-unavailable':1,'quarantine-unconfirmed':1});
  rows[6].quarantineAcknowledged = true;
  assert.equal(unavailableByBoundary(rows).active, 1);
  assert.throws(() => unavailableByBoundary(rows.slice(1)));
  for (const quarantineAcknowledged of [null,'false',0,1]) {
    const malformed = structuredClone(rows);
    malformed[6].quarantineAcknowledged = quarantineAcknowledged;
    assert.throws(() => unavailableByBoundary(malformed), /invalid quarantine/);
  }
  for (const change of [{registry:0},{owner:0},{session:'inactive'},{result:'unavailable'}]) {
    const crossed = structuredClone(rows);
    Object.assign(crossed[6],change);
    assert.throws(() => unavailableByBoundary(crossed), /contradictory terminal/);
  }
});

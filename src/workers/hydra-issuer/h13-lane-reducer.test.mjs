import test from 'node:test';
import assert from 'node:assert/strict';
import { reduceLanes } from './h13-lane-reducer.mjs';

const revision = '33e3abf2884bdd125eef4f047e25eb60d89527d0';
const epoch = 4;
function sample(kind, statuses) {
  return { kind, revision, epoch, schedule:'schedule-a', lanes: statuses.map((status, id) => ({
    id, revision, epoch, grant:'grant-a', correlation: `lane-${id}`, status, released: status === 200,
    basis: 'observed', authority: status === 503 ? 'unavailable' : status === 200 ? 'active' : 'inactive',
  })) };
}
function closed(sample, index) {
  Object.assign(sample.lanes[index], { basis: 'durable-closure', authority: 'suppressed', grant: 'grant-a',
    closure: { verified:true, revision, epoch, cleanupEpoch:epoch, wakeup:true, grant:'grant-a' } });
}
function expected(run) {
  return {kind:run.kind, revision:run.revision, epoch:run.epoch, schedule:run.schedule,
    lanes:run.lanes.map(({id, grant, correlation, authority, basis}) => ({id, grant, correlation, authority, basis}))};
}
const reduce = run => reduceLanes(run, expected(run));
test('independent outages remain counted and the healthy control releases once', () => {
  const failures = sample('independent', [503,503,503,503,400,503,503,503]);
  assert.deepEqual(reduce(failures), {kind:'independent', unavailable:7, released:0, withinLimit:false});
  const healthy = sample('independent', [200,400,400,400,400,400,400,400]);
  assert.deepEqual(reduce(healthy), {kind:'independent', unavailable:0, released:1, withinLimit:true});
});
test('code failures remain distinct from shared and concurrent closure', () => {
  const code = sample('code', [503,503,400,400,400,400,400,400]);
  for (let i = 2; i < 8; i++) closed(code, i);
  assert.deepEqual(reduce(code), {kind:'code', unavailable:2, released:0, withinLimit:false});
  for (const kind of ['shared-refresh','concurrent-refresh']) {
    const refresh = sample(kind, [503,400,400,400,400,400,400,400]);
    for (let i = 1; i < 8; i++) closed(refresh, i);
    assert.deepEqual(reduce(refresh), {kind, unavailable:1, released:0, withinLimit:true});
  }
});
test('rejects omitted, duplicated, stale, dropped and unsupported evidence', () => {
  const good = sample('shared-refresh', [503,400,400,400,400,400,400,400]);
  for (let i = 1; i < 8; i++) closed(good, i);
  const selected = expected(good);
  for (const mutate of [
    x => x.lanes.pop(), x => { x.lanes[1].id = 0; },
    x => { x.lanes[1].correlation = x.lanes[0].correlation; },
    x => { x.lanes[1].epoch++; }, x => { x.lanes[1].revision = '0'.repeat(40); },
    x => { x.lanes[1].closure.verified = false; }, x => { x.lanes[1].closure.cleanupEpoch++; },
    x => { x.lanes[1].closure.grant = 'other'; }, x => { x.lanes[1].closure.wakeup = false; },
    x => { x.lanes[1].status = 503; }, x => { x.lanes[1].released = true; },
    x => { x.lanes[0].status = 400; }, x => { x.lanes[1].authority = 'unavailable'; },
    x => { x.kind = 'independent'; },
  ]) {
    const changed = structuredClone(good); mutate(changed);
    assert.throws(() => reduceLanes(changed, selected));
  }
});


test('binds observed grants and first code reuse to selected evidence', () => {
  const code = sample('code', [503,503,400,400,400,400,400,400]);
  for (let i = 2; i < 8; i++) closed(code, i);
  const selected = expected(code);
  const changed = structuredClone(code);
  changed.lanes[1].grant = 'foreign';
  assert.throws(() => reduceLanes(changed, selected), /selected schedule/);
  const suppressed = structuredClone(code); suppressed.lanes[1].status = 400; closed(suppressed, 1);
  assert.throws(() => reduceLanes(suppressed, selected), /selected schedule/);
  const badSchedule = expected(suppressed);
  assert.throws(() => reduceLanes(suppressed, badSchedule), /lost-reply/);
  badSchedule.lanes[1].lostReply = true;
  suppressed.lanes[1].closure.lostReply = true;
  suppressed.lanes[1].closure.receiptCorrelation = suppressed.lanes[1].correlation;
  assert.equal(reduceLanes(suppressed, badSchedule).unavailable, 1);
  suppressed.lanes[1].closure.receiptCorrelation = 'other';
  assert.throws(() => reduceLanes(suppressed, badSchedule), /lost-reply/);
  assert.throws(() => reduceLanes(code, {...selected,schedule:'foreign'}), /invalid run/);
  const crossed = structuredClone(code); crossed.lanes[1].authority = 'inactive';
  assert.throws(() => reduceLanes(crossed, selected), /selected schedule/);
});

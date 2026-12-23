import test from 'node:test';
import assert from 'node:assert/strict';
import { reduceLanes } from './h13-lane-reducer.mjs';

const revision = '33e3abf2884bdd125eef4f047e25eb60d89527d0';
const epoch = 4;
function sample(kind, statuses) {
  return { kind, revision, epoch, grant:'grant-a', lanes: statuses.map((status, id) => ({
    id, revision, epoch, correlation: `lane-${id}`, status, released: status === 200,
    basis: 'observed', authority: status === 503 ? 'unavailable' : status === 200 ? 'active' : 'inactive',
  })) };
}
function closed(sample, index) {
  Object.assign(sample.lanes[index], { basis: 'durable-closure', authority: 'suppressed', grant: 'grant-a',
    closure: { verified:true, revision, epoch, cleanupEpoch:epoch, wakeup:true, grant:'grant-a' } });
}
test('independent outages remain counted and the healthy control releases once', () => {
  const failures = sample('independent', [503,503,503,503,400,503,503,503]);
  assert.deepEqual(reduceLanes(failures), {kind:'independent', unavailable:7, released:0, withinLimit:false});
  const healthy = sample('independent', [200,400,400,400,400,400,400,400]);
  assert.deepEqual(reduceLanes(healthy), {kind:'independent', unavailable:0, released:1, withinLimit:true});
});
test('code failures remain distinct from shared and concurrent closure', () => {
  const code = sample('code', [503,503,400,400,400,400,400,400]);
  for (let i = 2; i < 8; i++) closed(code, i);
  assert.deepEqual(reduceLanes(code), {kind:'code', unavailable:2, released:0, withinLimit:false});
  for (const kind of ['shared-refresh','concurrent-refresh']) {
    const refresh = sample(kind, [503,400,400,400,400,400,400,400]);
    for (let i = 1; i < 8; i++) closed(refresh, i);
    assert.deepEqual(reduceLanes(refresh), {kind, unavailable:1, released:0, withinLimit:true});
  }
});
test('rejects omitted, duplicated, stale, dropped and unsupported evidence', () => {
  const good = sample('shared-refresh', [503,400,400,400,400,400,400,400]);
  for (let i = 1; i < 8; i++) closed(good, i);
  for (const mutate of [
    x => x.lanes.pop(), x => { x.lanes[1].id = 0; },
    x => { x.lanes[1].correlation = x.lanes[0].correlation; },
    x => { x.lanes[1].epoch++; }, x => { x.lanes[1].revision = '0'.repeat(40); },
    x => { x.lanes[1].closure.verified = false; }, x => { x.lanes[1].closure.cleanupEpoch++; },
    x => { x.lanes[1].closure.grant = 'other'; }, x => { x.grant = 'other'; }, x => { x.lanes[1].closure.wakeup = false; },
    x => { x.lanes[1].status = 503; }, x => { x.lanes[1].released = true; },
    x => { x.lanes[0].status = 400; }, x => { x.lanes[1].authority = 'unavailable'; },
    x => { x.kind = 'independent'; },
  ]) {
    const changed = structuredClone(good); mutate(changed);
    assert.throws(() => reduceLanes(changed));
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewContinuity, reviewArchive} from './continuity-review.mjs';

const pin = {
  source: { revision: '1'.repeat(40), trackedOrUntrackedChanges: false },
  runtime: { workerd: 'synthetic', wrangler: 'fixture' },
  artifacts: Object.fromEntries(['.mapi/keto-sqlite-do/reactor.wasm',
    '.mapi/talos-poc/talos.wasm','worker/generated/nextgen.wasm']
    .map((name,i) => [name,{sha256:String(i).repeat(64),bytes:i+1}]))
};
function series() {
  const rows = {};
  let time = Date.UTC(2026,11,21);
  for (const [name,s] of Object.entries({short:5,nine:9,ten:10,eleven:11,quiet:15,repeat:15})) {
    const n = 100*s;
    const changed = s >= 10;
    rows[name] = {
      ...structuredClone(pin), environment:'loopback-workerd', qualified:false,
      measurementScope:'loopback-talos-only-control', rate:100, projectKeys:[7000,3000],
      loadStartedAt:new Date(time).toISOString(), loadDrainedAt:new Date(time+s*1000).toISOString(),
      reactorLoad:{'talos.start.initial':0,'talos.ready.initial':0,'keto.start.initial':0,'keto.ready.initial':0},
      matrix:{ projects:2, allowed:2, deniedBeforeRevoke:12,
        measuredStores:['mapi-owners','mapi-registry','talos-projects','keto-graphs'],
        freshDeniedAfterRevoke:8, heldDeniedAfterRevoke:2, injectedDependencyFailures:4,
        rejectedHandlerStarts:0, rejectedSQLiteChanges:0, rejectedAuditEvents:0,
        authorityEvidence:{projects:2,bootAndSchemaStable:true,alarmScheduledStable:true,rejectedSQLiteChanges:0} },
      load:{durationMs:s*1000,interrupted:false,operations:{verify:{offered:n,attempted:n,achieved:n,
        errors:0,retries:0,skipped:0,skips:{late:0,stopped:0,serialized:0,capacity:0}}}},
      statuses:{200:n}, successful:[70*s,30*s], attempts:[70*s,30*s],
      registryLifetime:changed?'reconstructed':'same-instance',
      durableRegistry:{complete:true,schemaUnchanged:true,routesUnchanged:true},
      postDrain:{allowed:2,foreign:401,withdrawn:403,neighbor:200,deniedStateUnchanged:true},
      ownerEvidence:[0,1].map(()=>({starts:0,changes:0,auditEvents:0,stableStateAndExpectedStarts:!changed,
        ...(changed?{mismatch:{registry:true,owner:false},registryMismatch:{boot:true,changes:false,schema:false}}:{})})),
    };
    time += s*1000 + 100;
  }
  return rows;
}
test('boot-only changes have a separate proposed verdict, never hosted qualification',()=>{
  const rows=reviewContinuity(series(),pin);
  assert.deepEqual(rows.map(r=>r.strict),[true,true,false,false,false,false]);
  assert.ok(rows.every(r=>r.proposed && !r.hostedQualified));
});
test('a full count cannot compensate for a truncated quiet interval',()=>{
  const rows=series();
  rows.repeat.loadDrainedAt=new Date(Date.parse(rows.repeat.loadStartedAt)+1000).toISOString();
  assert.throws(()=>reviewContinuity(rows,pin),/truncated load window: repeat/);
});
test('reject a coherent but different build',()=>{
  const other=structuredClone(pin);
  other.source.revision='2'.repeat(40);
  assert.ok(reviewContinuity(series(),other).every(r=>!r.proposed));
});
for (const [reason,change] of Object.entries({
  'owner restart': r=>r.ownerEvidence[0].mismatch.owner=true,
  'conflicting route': r=>r.durableRegistry.routesUnchanged=false,
  'schema drift': r=>r.durableRegistry.schemaUnchanged=false,
  'missing observation': r=>delete r.ownerEvidence[1],
  'lost withdrawal': r=>r.postDrain.withdrawn=200,
  'foreign principal': r=>r.postDrain.foreign=200,
  'forbidden effect': r=>r.postDrain.deniedStateUnchanged=false,
  'ambiguous lifetime': r=>r.registryLifetime='inconsistent',
  'contradictory owners': r=>r.ownerEvidence[1]={starts:0,changes:0,auditEvents:0,stableStateAndExpectedStarts:true},
  'missing skip reason': r=>delete r.load.operations.verify.skips.capacity,
  'hidden skip': r=>r.load.operations.verify.skips.late++,
  'missed slot': r=>r.load.operations.verify.achieved--,
  'owner audit': r=>r.ownerEvidence[1].auditEvents++,
})) test('reject '+reason,()=>{
  const rows=series();
  change(rows.ten);
  assert.equal(reviewContinuity(rows,pin).find(r=>r.name==='ten').proposed,false);
});
test('a changed runtime, missing durable evidence or reordered windows is invalid',()=>{
  for (const mutate of [r=>r.ten.runtime.workerd='new',r=>delete r.ten.durableRegistry,
    r=>r.ten.loadStartedAt=r.nine.loadStartedAt,r=>delete r.repeat]) {
    const rows=series(); mutate(rows);
    assert.throws(()=>reviewContinuity(rows,pin));
  }
});

function archiveFixture() {
  const rows = series();
  const anchors = [], entries = [];
  for (const [name, sample] of Object.entries(rows)) {
    for (const project of [0, 1]) {
      const anchor = {project, release:pin.source.revision, ownerBoot:String(project + 2).repeat(64),
        generation:7, auditHead:121 + project};
      anchors.push(anchor);
      entries.push({name, start:sample.loadStartedAt, end:sample.loadDrainedAt, before:{...anchor}, after:{...anchor}});
    }
  }
  const pages = [0,4,8].map((offset, i) => ({
    entries:entries.slice(offset, offset+4), next:i < 2 ? String(i+1) : null,
  }));
  return {rows,anchors,pages};
}

test('a complete independent archive can corroborate a local series without authorizing W-006', async () => {
  const {rows,anchors,pages} = archiveFixture();
  assert.deepEqual(await reviewArchive(rows,pin,anchors,cursor => pages[Number(cursor)]),
    {checked:12, pages:3, hostedQualified:false});
  assert.equal(reviewContinuity(rows,pin).filter(v => v.strict).length,2);
});
test('a shared hole in archive and owner pins cannot count as evidence', async () => {
  const {rows, anchors, pages} = archiveFixture();
  delete anchors[4];
  delete pages[1].entries[0];
  await assert.rejects(reviewArchive(rows, pin, anchors, async cursor => pages[Number(cursor)]),
    /missing owner anchor/);
});

test('page reads cannot move owner or window pins or shorten the expected archive', async () => {
  for (const fault of ['owner', 'time', 'short']) {
    const {rows, anchors, pages} = archiveFixture();
    await assert.rejects(reviewArchive(rows, pin, anchors, async cursor => {
      if (cursor === '1') {
        const record = pages[1].entries[0];
        if (fault === 'owner') {
          anchors[4].auditHead++;
          record.before.auditHead++;
          record.after.auditHead++;
        } else if (fault === 'time') {
          record.start = rows.ten.loadStartedAt = rows.short.loadStartedAt;
        } else {
          anchors.length = 8;
          pages[1].next = null;
        }
      }
      return pages[Number(cursor)];
    }), /archive does not match|truncated archive/);
  }
});

for (const [reason, change] of Object.entries({
  'early end': p => p[0].next = null,
  'repeated continuation': p => p[1].next = '1',
  'unavailable page': p => p[1] = null,
  'duplicate owner': p => p[1].entries[1] = p[1].entries[0],
  'changed generation': p => p[1].entries[1].after.generation++,
  'release drift': p => p[1].entries[1].before.release = 'f'.repeat(40),
  'lifecycle write': p => p[1].entries[1].after.auditHead++,
  'restarted owner': p => p[1].entries[1].after.ownerBoot = 'b'.repeat(64),
  'crossed time': p => p[1].entries[1].start = p[0].entries[0].start,
  'private detail': p => p[2].entries[0].body = 'fixture',
})) test('reject archive with ' + reason, async () => {
  const {rows,anchors,pages} = archiveFixture();
  change(pages);
  await assert.rejects(reviewArchive(rows,pin,anchors,cursor => pages[Number(cursor)]), assert.AssertionError);
});

import {reviewSeries} from './decision-series.mjs';

function decisions() {
  return Object.fromEntries(Object.keys(series()).map(name => {
    const trace = crypto.randomUUID();
    return [name, ['allow','neighbor','withdraw','foreign','withdrawn','neighbor','restore','restored','retire','retired']
      .map((step,i) => ({event:'talos.local.decision', trace, step, sequence:i+1,
        status:[200,200,204,401,403,200,204,200,204,403][i],elapsedMs:0}))];
  }));
}

test('post-drain recovery cannot repair a missed offer or promote the hosted gate', () => {
  const samples = series(), events = decisions();
  const fresh = reviewSeries(samples, pin, events);
  assert.ok(fresh.localComplete && !fresh.hostedQualified);
  assert.ok(!JSON.stringify(fresh).includes(events.short[0].trace));
  const op = samples.ten.load.operations.verify;
  op.skips.late++; op.skipped++; op.achieved--; op.attempted--;
  assert.equal(reviewSeries(samples,pin,events).localComplete, false);
  op.skips.late--;
  assert.throws(() => reviewSeries(samples,pin,events));
});
for (const [kind, change] of Object.entries({
  missing: rows => rows.ten.pop(),
  duplicate: rows => rows.repeat = rows.quiet,
  reordered: rows => rows.nine.reverse(),
  crossed: rows => rows.ten[2].trace = rows.short[0].trace,
  retired: rows => rows.eleven.at(-1).status = 200,
  leaked: rows => rows.short[0].subject = 'sentinel',
  duration: rows => rows.repeat[2].elapsedMs = -1,
})) test('reject ' + kind + ' post-drain evidence', () => {
  const events = decisions();
  change(events);
  assert.throws(() => reviewSeries(series(),pin,events));
});

test('late and capacity losses remain distinct after a successful post-drain matrix', () => {
  const samples = series();
  for (const [name,late,capacity] of [['short',41,123], ['repeat',4,0]]) {
    const row = samples[name];
    const op = row.load.operations.verify;
    op.skips.late = late;
    op.skips.capacity = capacity;
    op.skipped = late + capacity;
    op.achieved = op.attempted = op.offered - op.skipped;
    row.successful[0] -= op.skipped;
    row.attempts[0] -= op.skipped;
    row.statuses[200] = op.achieved;
  }
  const result = reviewSeries(samples,pin,decisions());
  assert.deepEqual(result.totals, {offered:6500, achieved:6332, skipped:168, errors:0,
    skips:{late:45,capacity:123,serialized:0,stopped:0}, decisions:60});
  assert.equal(result.localComplete,false);
  assert.equal(result.hostedQualified,false);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewContinuity} from './continuity-review.mjs';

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

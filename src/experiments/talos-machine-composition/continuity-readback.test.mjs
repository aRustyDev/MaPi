import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';
import { checkBoundaries, readLifecycle } from './continuity-readback.mjs';

function boundaries() {
  const record = () => ({bootId:randomUUID(), schemaDigest:'1'.repeat(64), changes:0});
  const registry = record();
  const first = [0,1].map(i => {
    const route = { project_id:'proj_' + i, origin:'synthetic-' + i, state:'active', object_name:'owner-' + i, generation:1 };
    return { registry, route, owner:{...record(),auditEvents:9,handlerStarts:1},
      talos:{...record(),project:route.project_id,alarmScheduled:false},
      alarms:{owner:null,registry:null,talos:null},
      store:{registrySchema:'2'.repeat(64),owner:{route:{...route},auditEvents:9,schema:'3'.repeat(64)},
        authority:{head:i ? 3006 : 7006, pages:i ? 12 : 28, digest:'4'.repeat(64),schema:'5'.repeat(64)}} };
  });
  const last = structuredClone(first);
  last[0].registry.bootId = randomUUID();
  return {first,last};
}

test('separate owners, exact alarms, independent stores and one reconstruction agree', () => {
  const {first,last} = boundaries();
  const result = checkBoundaries(first,last,'reconstructed');
  assert.equal(result.stable,true);
  assert.doesNotMatch(JSON.stringify(result), /bootId|project_id|digest|owner-/);
  assert.equal(checkBoundaries(first,first,'same-instance').stable,true);
  assert.throws(() => checkBoundaries(first,last,'same-instance'));
});
for (const [reason, alter] of Object.entries({
  'one-sided restart': a => a[0].owner.bootId = randomUUID(),
  'second Talos restart': a => a[1].talos.bootId = randomUUID(),
  'both projects alias one boot': a => a[1].owner.bootId = a[0].owner.bootId,
  'conflicting registry observations': a => a[1].registry = {...a[1].registry, bootId:randomUUID()},
  'missing alarm': a => delete a[0].alarms.registry,
  'scheduled alarm changed': a => a[1].alarms.talos = 123,
  'owner audit drift': a => a[0].owner.auditEvents++,
  'handler started': a => a[1].owner.handlerStarts++,
  'swapped authority': a => a[0].talos.project = a[1].route.project_id,
  'route replacement': a => a[1].route.object_name += '-new',
  'generation drift': a => a[0].store.owner.route.generation++,
  'registry schema change': a => a[0].store.registrySchema = '7'.repeat(64),
  'changed audit at the same head': a => a[0].store.authority.digest = 'a'.repeat(64),
  'missing owner': a => delete a[1],
})) test('readback rejects ' + reason, () => {
  const {first,last} = boundaries();
  alter(last);
  assert.throws(() => checkBoundaries(first,last,'reconstructed'));
});

function audit(t) {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(`CREATE TABLE mapi_lifecycle_audit(id INTEGER PRIMARY KEY, operation, principal, key_id, successor, occurred_at);
    CREATE TABLE issued_api_keys(key_id, request_id, status, updated_at, expires_at, scopes, actor_id);
    CREATE TABLE mapi_issue_receipts(key_id,request_id,project);
    CREATE TABLE mapi_rotation_receipts(id);`);
  for (let i=0;i<514;i++) {
    const id = randomUUID();
    db.prepare("INSERT INTO issued_api_keys VALUES(?,?,?,1,NULL,'read','fixture')").run(id,i,i<3 ? 2 : 1);
    db.prepare("INSERT INTO mapi_issue_receipts VALUES(?,?,'proj_a')").run(id,i);
    const insert = db.prepare("INSERT INTO mapi_lifecycle_audit VALUES(NULL,?,'fixture',?,NULL,1)");
    insert.run('issue',id);
    if (i<3) insert.run('revoke',id);
  }
  return db;
}
test('exhausts three pages, includes generation and detects same-count changes', t => {
  const db=audit(t), baseline=readLifecycle(db,'proj_a',511);
  assert.equal(baseline.pages,3);
  assert.equal(baseline.head,517);
  db.exec("UPDATE issued_api_keys SET updated_at=2 WHERE request_id=255");
  assert.notEqual(readLifecycle(db,'proj_a',511).digest,baseline.digest);
});
for (const [reason,sql] of Object.entries({
  'missing middle page':'DELETE FROM mapi_lifecycle_audit WHERE id BETWEEN 257 AND 512',
  'truncated tail':'DELETE FROM mapi_lifecycle_audit WHERE id=517',
  'repeated issue':'UPDATE mapi_lifecycle_audit SET key_id=(SELECT key_id FROM mapi_lifecycle_audit WHERE id=9) WHERE id=517',
  'extra effect':"INSERT INTO mapi_lifecycle_audit SELECT NULL,'revoke',principal,key_id,NULL,1 FROM mapi_lifecycle_audit WHERE id=517",
  'foreign receipt':"UPDATE mapi_issue_receipts SET project='other' WHERE request_id=500",
  'missing grant':'UPDATE issued_api_keys SET status=2 WHERE request_id=500',
})) test('SQLite readback rejects ' + reason,t => {
  const db=audit(t); db.exec(sql);
  assert.throws(() => readLifecycle(db,'proj_a',511));
});

import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { evaluateSnapshot } from './keto-profile.mjs';
import { createOwnerKetoCheck } from './owner-host.mjs';
import { createCapture, createReplay, classifyEvaluation, prepareEvaluation } from './split-owner-host.mjs';
import { installListRevision } from './list-revision.mjs';
import { listPolicyDigest } from './keto-policy.mjs';
import { execFileSync } from 'node:child_process';
import { projectSnapshot, assertSnapshotUnchanged } from './projection.mjs';
const source=process.env.MAPI_NEXTGEN_SOURCE || '.mapi/nextgen';
const db=new DatabaseSync(':memory:');
for (const name of ['000001_init.sql','000002_authz_mvp.sql']) {
 const sql=execFileSync('git',['-C',source,'show',`b0b74cd4a198428ea9b82910c217259ffc62b65c:apps/api/internal/storage/dialect/sqlite/migration/sql/${name}`],{encoding:'utf8'}).split('-- +goose Down')[0];
 db.exec(sql);
}
db.exec(`CREATE TABLE mapi_owner_fence (singleton INTEGER PRIMARY KEY, project_id TEXT, origin TEXT, object_name TEXT, generation INTEGER, state TEXT); INSERT INTO mapi_owner_fence VALUES(1,'p','https://p.example','owner-p',1,'active'); INSERT INTO projects(id,name,created_at,updated_at,preview_origins) VALUES('p','P',1,1,'[]'),('q','Q',1,1,'[]'); INSERT INTO teams(project_id,id,name,created_at,updated_at) VALUES('p','staff','staff',1,1); INSERT INTO users(project_id,id,schema_url,status,created_at,updated_at) VALUES('p','alice','schema','active',1,1); INSERT INTO authz_assignments(id,project_id,catalog_id,principal_type,principal_id,object_type,relation,scope_kind,created_at,updated_at) VALUES('direct','p','cat_sys_1','user','alice','project','admin','project',1,1),('team','p','cat_sys_1','team','staff','project','admin','project',1,1); INSERT INTO authz_membership_edges(project_id,member_type,member_id,set_type,set_id,created_at) VALUES('p','user','alice','team','staff',1);`);
const route={projectId:'p',origin:'https://p.example',objectName:'owner-p',generation:1};
const take=()=>projectSnapshot(db,route,'alice');
const wasm=new WebAssembly.Module(readFileSync('.mapi/keto-sqlite-do/reactor.wasm'));
const snapshot=take();
assert.equal(evaluateSnapshot(wasm,snapshot),true);
// Interrupt the actual snapshot reactor at the first host call. This
// synchronous injection is separate from cancellation over a binding.
for (const action of ['list','create','delete']) {
  const abort = new AbortController();
  let callbacks = 0;
  assert.throws(() => evaluateSnapshot(wasm, snapshot, action, () => {
    callbacks++;
    abort.abort();
    abort.signal.throwIfAborted();
  }), error => error === abort.signal.reason);
  assert.equal(callbacks, 1);
  assert.equal(evaluateSnapshot(wasm, snapshot, action), true);
  console.log(JSON.stringify({event:'keto.local.snapshot',action,callbacks,interrupted:true,recovered:true}));
}
const viewer = JSON.parse(snapshot);
viewer.assignments = [viewer.assignments.find(assignment => assignment[2] === 'user')];
viewer.assignments[0][5] = 'viewer';
assert.equal(evaluateSnapshot(wasm, JSON.stringify(viewer), 'list'), true);
assert.equal(evaluateSnapshot(wasm, JSON.stringify(viewer), 'create'), false);
viewer.assignments[0][3] = 'unrelated';
assert.equal(evaluateSnapshot(wasm, JSON.stringify(viewer), 'list'), false);
let tx=false;
const host=createOwnerKetoCheck({sql:{exec:(statement,...args)=>({toArray:()=>db.prepare(statement).all(...args)})},wasm,route:()=>route,inTransaction:()=>tx});
function hostCall(phase, action='create', user='alice') { const bytes=new TextEncoder().encode(JSON.stringify({phase,project:'p',principalType:'user',principal:user,action}));return host(()=>bytes.buffer,0,bytes.length); }
assert.equal(hostCall('begin'),1); tx=true; assert.equal(hostCall('commit','delete'),0,'action must match'); tx=false;
assert.equal(hostCall('begin'),1);tx=true;assert.equal(hostCall('commit','create','mallory'),0,'principal must match');tx=false;
assert.equal(hostCall('begin'),1);db.exec("UPDATE mapi_owner_fence SET generation=2");tx=true;assert.equal(hostCall('commit'),0,'generation must match');tx=false;db.exec("UPDATE mapi_owner_fence SET generation=1");
assert.equal(hostCall('begin'),1); tx=true;assert.equal(hostCall('commit'),1);assert.equal(hostCall('commit'),0,'one shot');tx=false;
assert.equal(hostCall('begin'),1);db.exec("UPDATE authz_assignments SET revoked_at=5 WHERE id='direct'");tx=true;assert.equal(hostCall('commit'),0,'revocation invalidates admitted check');tx=false;db.exec("UPDATE authz_assignments SET revoked_at=NULL WHERE id='direct'");
const sql = { exec(statement, ...args) {
  const result = db.prepare(statement).all(...args);
  return { toArray: () => result };
} };
const params={sql,route,inTransaction:()=>tx};
assert.equal(classifyEvaluation({digest:'d',allowed:true},'d'),'allow');assert.equal(classifyEvaluation({digest:'d',allowed:false},'d'),'deny');assert.equal(classifyEvaluation({digest:'x',allowed:true},'d'),'unavailable');assert.equal(classifyEvaluation({digest:'d',allowed:1},'d'),'unavailable');
let capture=createCapture(params);
const call=(f,phase,action='create',principal='alice')=>{const b=new TextEncoder().encode(JSON.stringify({phase,project:'p',principalType:'user',principal,action}));return f(()=>b.buffer,0,b.length);};
assert.equal(call(capture.check,'begin'),0,'preflight cannot write');
const policy = await listPolicyDigest();
await assert.rejects(prepareEvaluation(capture.result(), policy), /admin revision unavailable/);
db.exec("CREATE TABLE mapi_recovery_epoch (epoch TEXT); INSERT INTO mapi_recovery_epoch VALUES ('0')");
installListRevision({ sql: params.sql, transactionSync: callback => callback() }, route, policy);
capture = createCapture(params);
call(capture.check, 'begin');
const proof=capture.result();assert.ok(proof);assert.equal(evaluateSnapshot(wasm,proof.snapshot),true);
const replay=createReplay({...params,proof});assert.equal(call(replay,'begin'),1);tx=true;assert.equal(call(replay,'commit','delete'),0);tx=false;
const replay2=createReplay({...params,proof});assert.equal(call(replay2,'begin'),1);db.exec("UPDATE authz_assignments SET revoked_at=5 WHERE id='direct'");tx=true;assert.equal(call(replay2,'commit'),0,'stale detached allow rejected');tx=false;db.exec("UPDATE authz_assignments SET revoked_at=NULL WHERE id='direct'");
const revertedReplay = createReplay({...params,proof});
assert.equal(call(revertedReplay,'begin'),1); tx=true; assert.equal(call(revertedReplay,'commit'),0,'reverted change invalidates the old revision'); tx=false;
const fresh = createCapture(params);
call(fresh.check, 'begin');
const replay3=createReplay({...params,proof:fresh.result()});assert.equal(call(replay3,'begin'),1);tx=true;assert.equal(call(replay3,'commit'),1);assert.equal(call(replay3,'commit'),0);tx=false;


assert.equal(JSON.parse(snapshot).assignments.length,2);assert.equal(JSON.parse(snapshot).members.length,1);
db.exec('BEGIN IMMEDIATE');assertSnapshotUnchanged(db,route,'alice',snapshot);db.exec('COMMIT');
db.exec("UPDATE authz_assignments SET revoked_at=2 WHERE id='direct'");
assert.equal(evaluateSnapshot(wasm,take()),true, 'team path');
db.exec("DELETE FROM authz_membership_edges WHERE project_id='p'");
assert.equal(evaluateSnapshot(wasm,take()),false, 'removed team denies');
db.exec("UPDATE authz_assignments SET revoked_at=NULL WHERE id='direct'");
db.exec('BEGIN IMMEDIATE');assert.throws(()=>assertSnapshotUnchanged(db,route,'alice',snapshot),/snapshot changed/);db.exec('ROLLBACK');
db.exec("INSERT INTO authz_membership_edges(project_id,member_type,member_id,set_type,set_id,created_at) VALUES('p','user','alice','team','staff',1)");
const catalogSnapshot=take();db.exec("UPDATE authz_relation_closure SET depth=depth+1 WHERE rowid=(SELECT rowid FROM authz_relation_closure LIMIT 1)");assert.throws(()=>assertSnapshotUnchanged(db,route,'alice',catalogSnapshot),/snapshot changed/);
const after=take();db.exec("UPDATE authz_assignments SET revoked_at=2 WHERE id='direct'");assert.throws(()=>assertSnapshotUnchanged(db,route,'alice',after),/snapshot changed/);
assert.throws(()=>projectSnapshot(db,{...route,generation:2},'alice'),/owner fence mismatch/);
db.exec("UPDATE authz_assignments SET expires_at=100 WHERE id='team'");assert.throws(()=>take(),/expiring assignment unsupported/);const failedCapture=createCapture(params);assert.equal(call(failedCapture.check,'begin'),0);assert.equal(failedCapture.failed(),true);
console.log('Pinned SQLite schema: fresh snapshot matches in transaction; membership removal, grant revocation, stale generation and expiry fail closed.');

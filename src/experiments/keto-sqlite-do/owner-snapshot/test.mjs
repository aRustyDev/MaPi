import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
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
const snapshot=take();
assert.equal(JSON.parse(snapshot).assignments.length,2);assert.equal(JSON.parse(snapshot).members.length,1);
db.exec('BEGIN IMMEDIATE');assertSnapshotUnchanged(db,route,'alice',snapshot);db.exec('COMMIT');
db.exec("DELETE FROM authz_membership_edges WHERE project_id='p'");
db.exec('BEGIN IMMEDIATE');assert.throws(()=>assertSnapshotUnchanged(db,route,'alice',snapshot),/snapshot changed/);db.exec('ROLLBACK');
db.exec("INSERT INTO authz_membership_edges(project_id,member_type,member_id,set_type,set_id,created_at) VALUES('p','user','alice','team','staff',1)");
const catalogSnapshot=take();db.exec("UPDATE authz_relation_closure SET depth=depth+1 WHERE rowid=(SELECT rowid FROM authz_relation_closure LIMIT 1)");assert.throws(()=>assertSnapshotUnchanged(db,route,'alice',catalogSnapshot),/snapshot changed/);
const after=take();db.exec("UPDATE authz_assignments SET revoked_at=2 WHERE id='direct'");assert.throws(()=>assertSnapshotUnchanged(db,route,'alice',after),/snapshot changed/);
assert.throws(()=>projectSnapshot(db,{...route,generation:2},'alice'),/owner fence mismatch/);
db.exec("UPDATE authz_assignments SET expires_at=100 WHERE id='team'");assert.throws(()=>take(),/expiring assignment unsupported/);
console.log('Pinned SQLite schema: fresh snapshot matches in transaction; membership removal, grant revocation, stale generation and expiry fail closed.');

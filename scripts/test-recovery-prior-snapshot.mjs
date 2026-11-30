import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readPriorRecoverySnapshot, priorRecoverySnapshotDigest } from '../worker/recovery-prior-snapshot.js';

const db=new DatabaseSync(':memory:');
const sql={exec(query,...args){const statement=db.prepare(query);const rows=statement.columns().length?statement.all(...args):[];if(!statement.columns().length)statement.run(...args);return {toArray:()=>rows,one:()=>{assert.equal(rows.length,1);return rows[0]}};}};
db.exec(`CREATE TABLE mapi_owner_fence (
      singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
      project_id TEXT NOT NULL,
      origin TEXT NOT NULL,
      object_name TEXT NOT NULL,
      generation INTEGER NOT NULL CHECK (generation > 0),
      state TEXT NOT NULL CHECK (state IN ('pending', 'active', 'frozen', 'retired')),
      move_id TEXT,
      digest TEXT
  );
CREATE TABLE mapi_recovery_scope_stage (singleton INTEGER PRIMARY KEY, project_id TEXT NOT NULL, recovery_id TEXT NOT NULL, generation INTEGER NOT NULL, epoch TEXT NOT NULL, digest TEXT NOT NULL, cursor TEXT, row_count INTEGER NOT NULL, done INTEGER NOT NULL, running_digest TEXT NOT NULL, restored_cursor TEXT, restored_count INTEGER NOT NULL, restored_done INTEGER NOT NULL);
CREATE TABLE mapi_recovery_invalidation (singleton INTEGER PRIMARY KEY CHECK (singleton=1), project_id TEXT NOT NULL, recovery_id TEXT NOT NULL, phase TEXT NOT NULL, session_id TEXT, attempt_id TEXT, sessions INTEGER NOT NULL, attempts INTEGER NOT NULL, handoffs INTEGER NOT NULL, credentials INTEGER NOT NULL);`);
const digest='a'.repeat(64),recovery={recovery_id:'next',epoch:'next_epoch',generation:2,origin:'https://example.invalid',object_name:'owner'};
sql.exec('INSERT INTO mapi_owner_fence VALUES (1,?,?,?,?,?,?,NULL)','project',recovery.origin,recovery.object_name,2,'frozen','recovery:previous');
sql.exec('INSERT INTO mapi_recovery_scope_stage VALUES (1,?,?,?,?,?,?,?,?,?,?,?,?)','project','previous',2,'old_epoch',digest,'cursor',3,1,digest,'restored',4,1);
sql.exec('INSERT INTO mapi_recovery_invalidation VALUES (1,?,?,?,?,?,?,?,?,?)','project','previous','sessions','session',null,1,0,0,0);
const read=()=>readPriorRecoverySnapshot(sql,'project',recovery),first=read(),commitment=await priorRecoverySnapshotDigest(first);
assert.match(commitment,/^[a-f0-9]{64}$/);assert.equal(first.invalidation.phase,'sessions');
sql.exec('UPDATE mapi_recovery_invalidation SET sessions=2');assert.notEqual(await priorRecoverySnapshotDigest(read()),commitment);sql.exec('UPDATE mapi_recovery_invalidation SET sessions=1');
sql.exec("UPDATE mapi_recovery_invalidation SET recovery_id='other'");assert.throws(read,/Prior invalidation checkpoint mismatch/);sql.exec("UPDATE mapi_recovery_invalidation SET recovery_id='previous'");
sql.exec('UPDATE mapi_recovery_invalidation SET handoffs=1');assert.throws(read,/Prior invalidation checkpoint mismatch/);sql.exec('UPDATE mapi_recovery_invalidation SET handoffs=0');
sql.exec("UPDATE mapi_owner_fence SET move_id='recovery:other'");assert.throws(read,/Prior recovery snapshot mismatch/);sql.exec("UPDATE mapi_owner_fence SET move_id='recovery:previous'");
sql.exec("UPDATE mapi_recovery_scope_stage SET running_digest='wrong'");assert.throws(read,/Prior recovery snapshot mismatch/);sql.exec('UPDATE mapi_recovery_scope_stage SET running_digest=?',digest);
sql.exec("CREATE TRIGGER invalidation_trigger AFTER DELETE ON mapi_recovery_invalidation BEGIN SELECT 1; END");assert.throws(read,/trigger denied/);sql.exec('DROP TRIGGER invalidation_trigger');
sql.exec('CREATE TABLE dependent (id INTEGER REFERENCES mapi_recovery_scope_stage(singleton) ON DELETE CASCADE)');assert.throws(read,/dependency denied/);sql.exec('DROP TABLE dependent');
sql.exec('DROP TABLE mapi_recovery_invalidation');assert.equal(read().invalidation,null);assert.notEqual(await priorRecoverySnapshotDigest(read()),commitment);
assert.throws(()=>readPriorRecoverySnapshot(sql,'other',recovery),/Prior recovery snapshot mismatch/);
db.close();console.log('Prior-recovery snapshot validation binds checkpoints, rejects mismatches and triggers, and hashes partial invalidation state.');

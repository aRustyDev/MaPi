// Read-only inspection of one synthetic local workerd owner database. Never
// print identity, grant rows, paths, or the projected data.
import { DatabaseSync } from 'node:sqlite';
import { projectSnapshot, assertSnapshotUnchanged } from './projection.mjs';
const file = process.env.MAPI_SYNTHETIC_OWNER_DB;
if (!file) throw Error('MAPI_SYNTHETIC_OWNER_DB must name a synthetic local owner database');
const db = new DatabaseSync(file, {readOnly:true});
try {
  const fence = db.prepare("SELECT project_id, origin, object_name, generation FROM mapi_owner_fence WHERE singleton = 1 AND state = 'active'").get();
  if (!fence) throw Error('active owner unavailable');
  const user = db.prepare("SELECT id FROM users WHERE project_id = ? AND status = 'active' ORDER BY id LIMIT 1").get(fence.project_id);
  if (!user) throw Error('active synthetic principal unavailable');
  const route = {projectId:fence.project_id,origin:fence.origin,objectName:fence.object_name,generation:fence.generation};
  db.exec('BEGIN');
  const projection = projectSnapshot(db,route,user.id);
  assertSnapshotUnchanged(db,route,user.id,projection);
  db.exec('COMMIT');
  console.log('Synthetic owner projection recomputed unchanged in a read-only transaction.');
} finally { db.close(); }

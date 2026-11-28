import { DurableObject } from 'cloudflare:workers';

// Disposable, synthetic data only. The schema matches the owner control table.
export class RetentionFixture extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS mapi_hydra_admin_completion (project_id TEXT NOT NULL, kind TEXT NOT NULL, target TEXT NOT NULL, epoch TEXT NOT NULL, PRIMARY KEY (project_id, kind, target, epoch))');
    this.ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS mapi_hydra_admin_completion_age (project_id TEXT NOT NULL, kind TEXT NOT NULL, target TEXT NOT NULL, epoch TEXT NOT NULL, completed_at INTEGER NOT NULL, PRIMARY KEY (project_id, kind, target, epoch), FOREIGN KEY (project_id, kind, target, epoch) REFERENCES mapi_hydra_admin_completion (project_id, kind, target, epoch) ON DELETE CASCADE)');
  }
  seed(start, count) {
    if (!Number.isInteger(start) || !Number.isInteger(count) || count < 1 || count > 1000) throw Error('invalid synthetic batch');
    this.ctx.storage.transactionSync(() => {
      for (let i = start; i < start + count; i++) {
        const values = ['proj_00000000000000000000000000', i % 2 ? 'session' : 'user', `${i % 2 ? 'sess' : 'user'}_${String(i).padStart(26, '0')}`, '0'];
        this.ctx.storage.sql.exec('INSERT INTO mapi_hydra_admin_completion VALUES (?, ?, ?, ?)', ...values);
        this.ctx.storage.sql.exec('INSERT INTO mapi_hydra_admin_completion_age VALUES (?, ?, ?, ?, ?)', ...values, 1700000000000);
      }
    });
  }
  stats() {
    const sql = this.ctx.storage.sql;
    const plan = sql.exec('EXPLAIN QUERY PLAN SELECT 1 FROM mapi_hydra_admin_completion WHERE project_id = ? AND kind = ? AND target = ? AND epoch = ?', 'proj_00000000000000000000000000', 'user', `user_${String(10000).padStart(26, '0')}`, '0').toArray().map(row => row.detail);
    return { rows: sql.exec('SELECT COUNT(*) AS n FROM mapi_hydra_admin_completion').one().n, databaseBytes: sql.databaseSize, plan };
  }
  sampleLookup() {
    const sql = this.ctx.storage.sql;
    let found = 0;
    for (let i = 0; i < 1000; i++) found += sql.exec('SELECT 1 FROM mapi_hydra_admin_completion WHERE project_id = ? AND kind = ? AND target = ? AND epoch = ?', 'proj_00000000000000000000000000', i % 2 ? 'session' : 'user', `${i % 2 ? 'sess' : 'user'}_${String(i * 99).padStart(26, '0')}`, '0').toArray().length;
    return found;
  }
}
export default {
  async fetch(_request, env) {
    const object = env.RETENTION.getByName('qualification');
    const empty = await object.stats();
    const start = performance.now();
    for (let i = 0; i < 10000; i += 1000) await object.seed(i, 1000);
    const tenK = await object.stats();
    for (let i = 10000; i < 100000; i += 1000) await object.seed(i, 1000);
    const hundredK = await object.stats();
    const seedWallMs = performance.now() - start;
    const beforeLookup = performance.now();
    const found = await object.sampleLookup();
    return Response.json({ empty, tenK, hundredK, seedWallMs, lookupWallMs: performance.now() - beforeLookup, lookups: 1000, found });
  },
};

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateDsn, minimalEnvironment, psqlEnvironment } from './stage-db-dsn.mjs';
const target = { origin: 'db.example.test:5432', database: 'staging_kratos', role: 'runtime' };
const dsn = 'postgres://runtime:secret@db.example.test:5432/staging_kratos?sslmode=verify-full&sslrootcert=%2Ftmp%2Fca';
test('only accepts exact staging origin, database and role', () => {
  assert.doesNotThrow(() => validateDsn(dsn, target));
  for (const value of [dsn.replace('db.example.test', 'elsewhere.test'), dsn.replace('staging_kratos', 'other'), dsn.replace('runtime:', 'other:'), dsn.replace('5432', '5433'), dsn + '&sslmode=disable', dsn + '&user=other', dsn + '&host=elsewhere', dsn + '&options=-crole%3Dother', dsn.replace('verify-full', 'require')]) assert.throws(() => validateDsn(value, target));
});
test('database subprocess environment excludes inherited override variables', () => {
  process.env.PGHOST = 'elsewhere'; process.env.SERVE_ADMIN_HOST = '0.0.0.0';
  const env = minimalEnvironment(dsn);
  assert.equal(env.PGHOST, undefined); assert.equal(env.SERVE_ADMIN_HOST, undefined);
  delete process.env.PGHOST; delete process.env.SERVE_ADMIN_HOST;
});

test('psql receives decoded validated components without a URI or argv password', () => {
  const env = psqlEnvironment(validateDsn(dsn, target));
  assert.deepEqual({ host: env.PGHOST, port: env.PGPORT, database: env.PGDATABASE, user: env.PGUSER, password: env.PGPASSWORD, mode: env.PGSSLMODE, ca: env.PGSSLROOTCERT }, { host: 'db.example.test', port: '5432', database: 'staging_kratos', user: 'runtime', password: 'secret', mode: 'verify-full', ca: '/tmp/ca' });
  assert.equal(env.DSN, undefined);
});

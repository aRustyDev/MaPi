import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

if (!process.argv[2]) throw new Error('usage: node hosted-test.mjs <hosted fixture directory>');
const fixture = JSON.parse(await readFile(join(process.argv[2], 'fixture.json'), 'utf8'));
const postgres = process.argv[3] === 'postgres';
if (postgres && !process.argv[4]) throw new Error('hosted PostgreSQL requires a dedicated tunnel ID');
if (postgres) {
  fixture.tunnel = process.argv[4];
  fixture.pgGateway = fixture.gateway.replace(/-gateway$/, '-pg-gateway');
  fixture.pgEngine = fixture.engine.replace(/-sqlite$/, '-postgres');
  fixture.pgBase = `https://${fixture.pgGateway}.woven-4d9.workers.dev`;
  const { writeFile } = await import('node:fs/promises');
  await writeFile(join(process.argv[2], 'fixture.json'), JSON.stringify(fixture), { mode: 0o600 });
}
const result = spawnSync(process.execPath, ['control.mjs'], {
  stdio: 'inherit',
  env: { ...process.env, KRATOS_STORAGE: postgres ? 'postgres' : 'sqlite', KRATOS_HOSTED_URL: postgres ? fixture.pgBase : fixture.base, KRATOS_HOSTED_GATE: fixture.gate, ...(postgres ? { KRATOS_HOSTED_PG_FIXTURE: process.argv[2] } : {}) },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;

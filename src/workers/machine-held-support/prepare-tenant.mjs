import { constants, closeSync, fstatSync, openSync, readFileSync, writeFileSync } from 'node:fs';
import { parseTenantMap } from '../machine-stage/tenant-map.js';

if (process.argv.length !== 4) throw Error('Expected protected fixture and output paths');
const [source, destination] = process.argv.slice(2);
let fd;
try {
  fd = openSync(source, constants.O_RDONLY | constants.O_NOFOLLOW);
  const stat = fstatSync(fd);
  if (!stat.isFile() || (stat.mode & 0o777) !== 0o600 || stat.size > 16384) throw Error('Fixture file must be a protected regular file');
  let rows;
  try { rows = JSON.parse(readFileSync(fd, 'utf8')); } catch { throw Error('Invalid fixture JSON'); }
  const map = parseTenantMap(JSON.stringify(Array.isArray(rows) ? rows.map(({ projectId, tenantId }) => ({ projectId, tenantId })) : rows));
  if (!map) throw Error('Expected exactly two distinct project mappings');
  writeFileSync(destination, JSON.stringify({ MAPI_MACHINE_TENANT_MAP: JSON.stringify(map) }) + '\n', { flag: 'wx', mode: 0o600 });
} finally {
  if (fd !== undefined) closeSync(fd);
}

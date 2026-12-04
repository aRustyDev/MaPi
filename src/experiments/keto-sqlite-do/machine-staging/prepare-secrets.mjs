// Convert the protected, server-owned MaPi fixture array to a Wrangler secrets file.
// Do not print values or overwrite an existing output.
import { constants, closeSync, fstatSync, openSync, readFileSync, writeFileSync } from 'node:fs';
import { fixtures } from './scope.js';

if (process.argv.length !== 4) throw new Error('Expected source fixture and output secret file paths');
const [source, destination] = process.argv.slice(2);
let fd;
try {
  fd = openSync(source, constants.O_RDONLY | constants.O_NOFOLLOW);
  const stat = fstatSync(fd);
  if (!stat.isFile() || (stat.mode & 0o777) !== 0o600 || stat.size > 16384) throw new Error('Fixture file must be a protected regular file');
  const rows = fixtures(readFileSync(fd, 'utf8'));
  if (!rows || rows.length === 0) throw new Error('Invalid fixture array');
  writeFileSync(destination, JSON.stringify({ MAPI_KETO_FIXTURES: JSON.stringify(rows) }) + '\n', { flag: 'wx', mode: 0o600 });
} finally {
  if (fd !== undefined) closeSync(fd);
}

import { constants, closeSync, fstatSync, openSync, readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { fixtures } from '../../experiments/keto-sqlite-do/machine-staging/scope.js';

if (process.argv.length !== 5 || !['secret', 'loopback'].includes(process.argv[2])) throw Error('Expected secret or loopback, protected fixture, and output paths');
const [, , mode, source, destination] = process.argv;
let fd;
try {
  fd = openSync(source, constants.O_RDONLY | constants.O_NOFOLLOW);
  const stat = fstatSync(fd);
  if (!stat.isFile() || (stat.mode & 0o777) !== 0o600 || stat.size > 16384) throw Error('Fixture file must be a protected regular file');
  const rows = fixtures(readFileSync(fd, 'utf8'));
  if (!rows || rows.length !== 2 || rows[0].projectId === rows[1].projectId) throw Error('Expected two distinct fixtures');
  const ids = JSON.stringify(rows.map(row => row.projectId));
  const output = mode === 'secret'
    ? JSON.stringify({ SYNTHETIC_PROJECTS: ids }) + '\n'
    : `HOLD_LOOPBACK_TOKEN=${randomBytes(32).toString('hex')}\nHOLD_LOOPBACK_PROJECTS='${ids}'\n`;
  writeFileSync(destination, output, { flag: 'wx', mode: 0o600 });
} finally {
  if (fd !== undefined) closeSync(fd);
}

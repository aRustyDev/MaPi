import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { parseTenantMap } from './tenant-map.js';

// Read protected operator input; refuse overwrite to preserve reviewed mapping.
const input = process.argv[2];
if (!input || process.argv.length !== 3) throw Error('Provide one protected JSON mapping file');
const text = await readFile(input, 'utf8');
let rows;
try { rows = JSON.parse(text); } catch { throw Error('Invalid mapping JSON'); }
const tenantRows = Array.isArray(rows) ? rows.map(({projectId, tenantId}) => ({projectId, tenantId})) : rows;
const mapping = parseTenantMap(JSON.stringify(tenantRows));
if (!mapping) throw Error('Expected exactly two distinct project mappings');
const directory = resolve('.mapi/machine-private');
await mkdir(directory, { recursive: true, mode: 0o700 });
await writeFile(resolve(directory, 'tenant.json'), JSON.stringify({ MAPI_MACHINE_TENANT_MAP: JSON.stringify(mapping) }), { mode: 0o600, flag: 'wx' });
console.log('Created private machine tenant secrets.');

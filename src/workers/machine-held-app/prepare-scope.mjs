import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { readProtectedJson } from './protected-json.mjs';
import { evidenceScope } from './evidence.js';

// Explicit trusted provisioning record: ordered projectId and fixed origin.
if (process.argv.length !== 3) throw Error('Provide the protected reviewed scope records');
const directory = resolve('.mapi/machine-held-private');
const rows = evidenceScope(await readFile(process.argv[2], 'utf8'));
const fixtures = await readProtectedJson(resolve(directory, 'fixtures.json'));
if (!rows || !Array.isArray(fixtures) || fixtures.length !== 2 || rows.some((row, i) => row.projectId !== fixtures[i]?.projectId)) throw Error('Scope records do not match the provisioned fixture order');
const token = (await readProtectedJson(resolve(directory, 'relay-token.json')))?.token;
if (!/^[a-f0-9]{64}$/.test(token)) throw Error('Invalid relay token');
const owner = await readProtectedJson(resolve(directory, 'owner.json'));
if (typeof owner.MAPI_MASTER_KEY !== 'string' || typeof owner.MAPI_OPERATOR_TOKEN !== 'string') throw Error('Invalid owner secrets');
const scope = JSON.stringify(rows);
await writeFile(resolve(directory, 'scope.json'), JSON.stringify({MAPI_MACHINE_EVIDENCE_SCOPE: scope}), {mode: 0o600, flag: 'wx'});
await writeFile(resolve(directory, 'app-scoped.json'), JSON.stringify({...owner, MAPI_MACHINE_EVIDENCE_SCOPE: scope}), {mode: 0o600, flag: 'wx'});
await writeFile(resolve(directory, 'relay.env'), `HELD_APP_LOOPBACK_TOKEN=${token}\nHELD_APP_LOOPBACK_SCOPE='${scope}'\n`, {mode: 0o600, flag: 'wx'});
console.log('Created protected held app scope and relay configuration.');

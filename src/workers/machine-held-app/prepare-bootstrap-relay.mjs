import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { readProtectedJson } from './protected-json.mjs';
const directory = resolve('.mapi/machine-held-private');
const token = (await readProtectedJson(resolve(directory, 'relay-token.json')))?.token;
if (!/^[a-f0-9]{64}$/.test(token)) throw Error('Invalid relay token');
await writeFile(resolve(directory, 'bootstrap-relay.env'), `HELD_APP_LOOPBACK_TOKEN=${token}\n`, {mode: 0o600, flag: 'wx'});
console.log('Created protected bootstrap relay configuration.');

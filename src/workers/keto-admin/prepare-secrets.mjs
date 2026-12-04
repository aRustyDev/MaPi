import { generateKeyPairSync, randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const directory = resolve('.mapi/keto-admin-private');
await mkdir('.mapi', { recursive: true, mode: 0o700 });
await mkdir(directory, { mode: 0o700 });
const { privateKey } = generateKeyPairSync('rsa', {
  modulusLength: 4096,
  privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
  publicKeyEncoding: { type: 'spki', format: 'pem' },
});
const key = Buffer.from(JSON.stringify({ id: 'keto-admin-private.pem', pem: privateKey })).toString('base64');
const controlToken = randomBytes(32).toString('base64url');
const owner = {
  MAPI_MASTER_KEY: key,
  MAPI_OPERATOR_TOKEN: randomBytes(32).toString('base64url'),
  MAPI_PHASE1_CONTROL_TOKEN: controlToken,
};
const control = {
  MAPI_OPERATOR_TOKEN: randomBytes(32).toString('base64url'),
  MAPI_PHASE1_CONTROL_TOKEN: controlToken,
};
for (const [name, config] of [['owner', owner], ['control', control]]) {
  await writeFile(resolve(directory, `${name}.json`), JSON.stringify(config), { mode: 0o600, flag: 'wx' });
}
console.log('Created separate private Admin owner and control secrets under .mapi/keto-admin-private.');

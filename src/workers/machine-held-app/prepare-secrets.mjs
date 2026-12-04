import { generateKeyPairSync, randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const directory = resolve('.mapi/machine-held-private');
await mkdir(directory, { recursive: true, mode: 0o700 });
const { privateKey } = generateKeyPairSync('rsa', {
  modulusLength: 4096, privateKeyEncoding: { type: 'pkcs1', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' },
});
const owner = {
  MAPI_MASTER_KEY: Buffer.from(JSON.stringify({ id: 'machine-held-private.pem', pem: privateKey })).toString('base64'),
  MAPI_OPERATOR_TOKEN: randomBytes(32).toString('base64url'),
};
await writeFile(resolve(directory, 'owner.json'), JSON.stringify(owner), { mode: 0o600, flag: 'wx' });
console.log('Created private held app owner secrets. Preserve the file across redeployments.');

await writeFile(resolve(directory, 'relay-token.json'), JSON.stringify({token: randomBytes(32).toString('hex')}), { mode: 0o600, flag: 'wx' });

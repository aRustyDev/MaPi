// Create isolated Wrangler secrets files once. Never reuse or replace them after
// provisioning a namespace, and keep an independently protected backup.
import { generateKeyPairSync, randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { isAbsolute, resolve } from 'node:path';

const output = process.argv[2];
if (!output || !isAbsolute(output) || resolve(output) !== output) throw Error('provide a new absolute output directory');
await mkdir(output, { mode: 0o700 });
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 4096,
  privateKeyEncoding: { type: 'pkcs1', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
const app = { MAPI_MASTER_KEY: Buffer.from(JSON.stringify({ id: 'master-key.pem', pem: privateKey })).toString('base64'),
  MAPI_OPERATOR_TOKEN: randomBytes(32).toString('base64url') };
const issuer = { HYDRA_SYSTEM_SECRET: randomBytes(32).toString('hex'), HYDRA_COOKIE_SECRET: randomBytes(32).toString('hex') };
await writeFile(resolve(output, 'app.json'), JSON.stringify(app), { mode: 0o600, flag: 'wx' });
await writeFile(resolve(output, 'issuer.json'), JSON.stringify(issuer), { mode: 0o600, flag: 'wx' });
console.log('Created private isolated app and issuer secret files. Securely back them up before provisioning.');

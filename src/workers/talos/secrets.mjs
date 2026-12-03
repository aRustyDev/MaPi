import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
await mkdir('.mapi', { recursive: true, mode: 0o700 });
const secret = () => randomBytes(32).toString('hex');
await writeFile('.mapi/talos-staging-secrets.json', JSON.stringify({ TALOS_HMAC: secret(), PROJECT_A_TOKEN: secret(), PROJECT_B_TOKEN: secret() }, null, 2), { mode: 0o600, flag: 'wx' });
console.log('Created .mapi/talos-staging-secrets.json with mode 0600; preserve it securely.');

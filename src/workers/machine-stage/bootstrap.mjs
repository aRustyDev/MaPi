import { open, readFile, unlink } from 'node:fs/promises';
import { resolve } from 'node:path';

const address = new URL(process.argv[2] ?? 'http://127.0.0.1:8787');
if (process.argv.length > 3 || address.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(address.hostname) || address.username || address.password || address.pathname !== '/' || address.search || address.hash) throw Error('Provide a loopback HTTP origin');
const directory = resolve('.mapi/machine-private');
const secrets = JSON.parse(await readFile(resolve(directory, 'owner.json'), 'utf8'));
if (typeof secrets.MAPI_OPERATOR_TOKEN !== 'string' || !secrets.MAPI_OPERATOR_TOKEN) throw Error('Missing private owner token');
const file = resolve(directory, 'fixtures.json');
const output = await open(file, 'wx', 0o600);
let complete = false;
try {
  async function provision(path, body) {
    const response = await fetch(new URL(path, address), { method: 'POST', headers: { authorization: `Bearer ${secrets.MAPI_OPERATOR_TOKEN}`, 'content-type': 'application/json' }, body: JSON.stringify(body), redirect: 'manual', signal: AbortSignal.timeout(30000) });
    if (response.status !== 200) throw Error(`Synthetic project provisioning returned ${response.status}`);
    const result = await response.json();
    if (typeof result.projectId !== 'string' || !/^proj_[A-Za-z0-9_-]{1,120}$/.test(result.projectId)) throw Error('Invalid project response');
    return result.projectId;
  }
  const a = await provision('/a/_mapi/admin/init', { name: 'Synthetic machine A' });
  const b = await provision('/a/_mapi/admin/projects', { name: 'Synthetic machine B', origin: 'https://b.machine-stage.invalid' });
  if (a === b) throw Error('Synthetic projects must be distinct');
  await output.writeFile(JSON.stringify([
    { projectId: a, tenantId: 'tenant-a', principalId: 'synthetic-machine-a' },
    { projectId: b, tenantId: 'tenant-b', principalId: 'synthetic-machine-b' },
  ]));
  complete = true;
  console.log('Stored two synthetic project scopes in private fixtures.json.');
} finally {
  await output.close();
  if (!complete) await unlink(file);
}

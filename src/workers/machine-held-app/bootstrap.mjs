import { open } from 'node:fs/promises';
import { request } from 'node:http';
import { resolve } from 'node:path';
import { readProtectedJson } from './protected-json.mjs';

const address = new URL(process.argv[2] ?? 'http://127.0.0.1:8788');
if (process.argv.length > 3 || address.protocol !== 'http:' || address.hostname !== '127.0.0.1' || address.username || address.password || address.pathname !== '/' || address.search || address.hash) throw Error('Provide a loopback HTTP origin');
const directory = resolve('.mapi/machine-held-private');
const secrets = await readProtectedJson(resolve(directory, 'owner.json'));
if (typeof secrets.MAPI_OPERATOR_TOKEN !== 'string' || !secrets.MAPI_OPERATOR_TOKEN) throw Error('Missing private owner token');
const relay = await readProtectedJson(resolve(directory, 'relay-token.json'));
if (!/^[a-f0-9]{64}$/.test(relay.token)) throw Error('Missing relay token');
const file = resolve(directory, 'fixtures.json');
const output = await open(file, 'wx', 0o600);
let complete = false;
try {
  // Direct numeric loopback only: no proxy, connection pooling or redirects.
  function call(path, method, headers, body) {
    return new Promise((resolve, reject) => {
      const req = request({hostname:'127.0.0.1', port:address.port || 80, path, method, headers, agent:false, timeout:30000}, response => {
        const chunks = []; let size = 0;
        response.on('data', chunk => { size += chunk.length; if (size > 4096) response.destroy(Error('Response too large')); else chunks.push(chunk); });
        response.on('error', reject);
        response.on('end', () => {
          if (response.statusCode !== 200) return reject(Error('Relay request failed'));
          try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch { reject(Error('Invalid relay response')); }
        });
      });
      req.on('timeout', () => req.destroy(Error('Relay request timed out')));
      req.on('error', reject);
      req.end(body);
    });
  }
  const identity = await call('/identity', 'GET', {'x-fixture-gate':relay.token});
  if (identity?.service !== 'mapi-machine-held-private-staging') throw Error('Held app relay identity mismatch');
  async function provision(path, body) {
    const result = await call(path, 'POST', {authorization:`Bearer ${secrets.MAPI_OPERATOR_TOKEN}`, 'content-type':'application/json', 'x-fixture-gate':relay.token}, JSON.stringify(body));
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
  if (!complete) console.error('Bootstrap incomplete; reconcile persistent projects and retained fixture file before retrying.');
}

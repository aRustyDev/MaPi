import { request } from 'node:https';
import { resolve } from 'node:path';
import { protectedJson, writePrivateInventory } from './talos-deployment-collector.mjs';

const id = /^[a-f0-9]{32}$/i;
const workerName = /^[a-z0-9-]{1,80}$/;
const safeRole = /^[A-Za-z][A-Za-z0-9]{0,24}$/;
const exactTime = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/;
const endpoint = 'api.cloudflare.com';

function queryCloudflare(query, token) {
  const payload = JSON.stringify({ query });
  return new Promise((accept, reject) => {
    const req = request({ hostname: endpoint, port: 443, path: '/client/v4/graphql', method: 'POST', agent: false,
      signal: AbortSignal.timeout(30_000), headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json', 'content-length': Buffer.byteLength(payload) } }, async res => {
      try {
        let text = '';
        for await (const chunk of res) {
          text += chunk;
          if (text.length > 262_144) throw Error('Analytics response too large');
        }
        const body = JSON.parse(text);
        if (res.statusCode !== 200 || body.errors?.length) throw Error('Analytics query refused');
        accept(body.data);
      } catch { reject(Error('Analytics unavailable')); }
    });
    req.on('error', () => reject(Error('Analytics unavailable')));
    req.end(payload);
  });
}

async function main() {
  const [filename, start, end, output] = process.argv.slice(2);
  if (process.argv.length !== 6 || !exactTime.test(start) || !exactTime.test(end) || Date.parse(end) <= Date.parse(start) ||
      Date.parse(end) - Date.parse(start) > 3_600_000 || !process.env.CLOUDFLARE_API_TOKEN) throw Error('Invalid analytics window');
  const inventory = await protectedJson(resolve(filename));
  const { accountId, workers, namespaces } = inventory;
  if (!id.test(accountId) || !Array.isArray(workers) || workers.length !== 7 ||
      workers.some(w => !safeRole.test(w.role) || !workerName.test(w.name)) ||
      Object.entries(namespaces).some(([key, value]) => !safeRole.test(key) || !id.test(value))) throw Error('Invalid qualified inventory');
  const token = process.env.CLOUDFLARE_API_TOKEN;
  const quoted = JSON.stringify;
  const timerange = `datetime_geq:${quoted(start)},datetime_lt:${quoted(end)}`;
  const wrap = body => `{viewer{accounts(filter:{accountTag:${quoted(accountId)}}){${body}}}}`;
  const invocations = workers.map(({role,name}) => `${role}:workersInvocationsAdaptive(limit:1,filter:{${timerange},scriptName:${quoted(name)}}){sum{requests errors subrequests cpuTimeUs startupCpuTimeUs}max{memoryUsageBytes wasmMemoryBytes startupCpuTimeUs}quantiles{cpuTimeP50 cpuTimeP95 cpuTimeP99 startupCpuTimeUsP95 startupCpuTimeUsP99 memoryUsageBytesP95 memoryUsageBytesP99 memoryUsageBytesP999 wasmMemoryBytesP99 wallTimeP95 wallTimeP99}}`).join(' ');
  const objects = Object.entries(namespaces).map(([role,namespaceId]) => `${role}:durableObjectsInvocationsAdaptiveGroups(limit:1,filter:{${timerange},namespaceId:${quoted(namespaceId)}}){sum{requests errors wallTime}quantiles{cpuTimeP50 cpuTimeP95 cpuTimeP99 wallTimeP95 wallTimeP99}}`).join(' ');
  const storage = Object.entries(namespaces).map(([role,namespaceId]) => `${role}:durableObjectsPeriodicGroups(limit:1,filter:{${timerange},namespaceId:${quoted(namespaceId)}}){sum{activeTime cpuTime duration rowsRead rowsWritten storageReadUnits storageWriteUnits storageDeletes subrequests exceededCpuErrors exceededMemoryErrors fatalInternalErrors}quantiles{memoryUsageBytesP95 memoryUsageBytesP99 memoryUsageBytesP999}}`).join(' ');
  const groups = { workers: invocations, objects, storage };
  const stats = { start, end };
  await Promise.all(Object.entries(groups).map(async ([section, selection]) => {
    try { stats[section] = (await queryCloudflare(wrap(selection), token)).viewer.accounts[0]; }
    catch { stats[section] = null; }
  }));
  const required = { workers: ['app'], objects: ['appOwner', 'talos', 'keto'], storage: ['appOwner', 'talos', 'keto'] };
  const missing = Object.entries(required).flatMap(([section, roles]) => roles.filter(role => !stats[section]?.[role]?.length).map(role => `${section}.${role}`));
  await writePrivateInventory(resolve(output), { ...stats, missing });
  console.log(JSON.stringify({ workers: Boolean(stats.workers), objects: Boolean(stats.objects), storage: Boolean(stats.storage), missing }));
  if (!stats.workers) process.exitCode = 1;
}
try { await main(); } catch { console.error('Protected hosted analytics unavailable.'); process.exitCode = 1; }

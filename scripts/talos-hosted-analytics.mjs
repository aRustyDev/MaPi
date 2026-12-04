import { request } from 'node:https';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { protectedJson, writePrivateInventory } from './talos-deployment-collector.mjs';
import { namespaceOwnerRoles, normalizeDeployment } from './talos-deployment-pin.mjs';

const exactTime = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/;
const endpoint = 'api.cloudflare.com';

function analyticsWindow(start, end) {
  const parse = value => {
    if (typeof value !== 'string' || !exactTime.test(value)) return NaN;
    const timestamp = Date.parse(value);
    return Number.isFinite(timestamp) && new Date(timestamp).toISOString() === value ? timestamp : NaN;
  };
  const from = parse(start), to = parse(end), duration = to - from;
  if (!Number.isFinite(duration) || duration <= 0 || duration > 3_600_000) throw Error('Invalid analytics window');
  return { from, to };
}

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

export function buildAnalyticsQueries(inventory, start, end) {
  analyticsWindow(start, end);
  const { accountId, workers, namespaces } = normalizeDeployment(inventory);
  const versions = Object.fromEntries(workers.map(({ role, versionId }) => [role, versionId]));
  const quoted = JSON.stringify;
  const timerange = `datetime_geq:${quoted(start)},datetime_lt:${quoted(end)}`;
  const wrap = body => `{viewer{accounts(filter:{accountTag:${quoted(accountId)}}){${body}}}}`;
  const invocations = workers.map(({ role, name, versionId }) => `
    ${role}:workersInvocationsAdaptive(limit:1,filter:{${timerange},scriptName:${quoted(name)},scriptVersion:${quoted(versionId)}}) {
      dimensions { scriptVersion }
      sum { requests errors subrequests cpuTimeUs startupCpuTimeUs }
      max { memoryUsageBytes wasmMemoryBytes startupCpuTimeUs }
      quantiles {
        cpuTimeP50 cpuTimeP95 cpuTimeP99 startupCpuTimeUsP95 startupCpuTimeUsP99
        memoryUsageBytesP95 memoryUsageBytesP99 memoryUsageBytesP999 wasmMemoryBytesP99 wallTimeP95 wallTimeP99
      }
    }`).join('');
  // Independent optional evidence: startup CPU by minute, not startup counts.
  const startupMinutes = workers.map(({ role, name, versionId }) => `
    ${role}:workersInvocationsAdaptive(limit:61,orderBy:[datetimeMinute_ASC],filter:{${timerange},scriptName:${quoted(name)},scriptVersion:${quoted(versionId)}}) {
      dimensions { scriptVersion datetimeMinute }
      sum { requests startupCpuTimeUs }
      max { startupCpuTimeUs }
    }`).join('');
  const objects = Object.entries(namespaces).map(([role, namespaceId]) => `
    ${role}:durableObjectsInvocationsAdaptiveGroups(limit:1,filter:{${timerange},namespaceId:${quoted(namespaceId)},scriptVersion:${quoted(versions[namespaceOwnerRoles[role]])}}) {
      dimensions { scriptVersion }
      sum { requests errors wallTime }
      quantiles { cpuTimeP50 cpuTimeP95 cpuTimeP99 wallTimeP95 wallTimeP99 }
    }`).join('');
  const storage = Object.entries(namespaces).map(([role, namespaceId]) => `
    ${role}:durableObjectsPeriodicGroups(limit:1,filter:{${timerange},namespaceId:${quoted(namespaceId)}}) {
      sum {
        activeTime cpuTime duration rowsRead rowsWritten storageReadUnits storageWriteUnits storageDeletes
        subrequests exceededCpuErrors exceededMemoryErrors fatalInternalErrors
      }
      quantiles { memoryUsageBytesP95 memoryUsageBytesP99 memoryUsageBytesP999 }
    }`).join('');
  return { workers: wrap(invocations), objects: wrap(objects), storage: wrap(storage), startupMinutes: wrap(startupMinutes) };
}

export function partitionInvocationMetrics(metrics, versions) {
  const accepted = {}, mismatched = [];
  for (const [role, version] of Object.entries(versions)) {
    const rows = metrics?.[role];
    if (rows === undefined) continue;
    if (!Array.isArray(rows) || rows.some(row => {
      const actual = row?.dimensions?.scriptVersion;
      return typeof actual !== 'string' || actual.toLowerCase() !== version.toLowerCase();
    })) {
      mismatched.push(role);
      continue;
    }
    accepted[role] = rows;
  }
  return { accepted, mismatched };
}

// Minute labels identify overlapping buckets; a partial first/last minute is
// allowed. Missing rows are unknown, not proof of no startup CPU.
export function summarizeStartupMinutes(metrics, versions, start, end) {
  const { from, to } = analyticsWindow(start, end);
  const first = Math.floor(from / 60000) * 60000;
  const last = Math.floor((to - 1) / 60000) * 60000;
  const roles = {};
  for (const [role, version] of Object.entries(versions)) {
    const rows = metrics?.[role];
    if (!Array.isArray(rows)) { roles[role] = { status: 'unavailable' }; continue; }
    if (!rows.length) { roles[role] = { status: 'no-observations' }; continue; }
    const seen = new Set(), clean = [];
    let valid = rows.length <= 61;
    for (const row of rows) {
      const actual = row?.dimensions?.scriptVersion, label = row?.dimensions?.datetimeMinute;
      const minute = typeof label === 'string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:00(?:\.000)?Z$/.test(label) ? Date.parse(label) : NaN;
      const canonical = Number.isFinite(minute) ? new Date(minute).toISOString() : null;
      const values = [row?.sum?.requests, row?.sum?.startupCpuTimeUs, row?.max?.startupCpuTimeUs];
      if (typeof actual !== 'string' || actual.toLowerCase() !== version.toLowerCase() ||
          !canonical || canonical !== (label.endsWith('.000Z') ? label : `${label.slice(0, -1)}.000Z`) || minute < first || minute > last || seen.has(minute) ||
          values.some(value => typeof value !== 'number' || !Number.isFinite(value) || value < 0)) { valid = false; break; }
      seen.add(minute);
      clean.push({ minute: canonical, requests: values[0], startupCpuTimeUs: values[1], maxStartupCpuTimeUs: values[2] });
    }
    if (!valid) { roles[role] = { status: 'invalid' }; continue; }
    clean.sort((a, b) => a.minute.localeCompare(b.minute));
    roles[role] = { status: 'observed', observedBuckets: clean.length, positiveStartupCpuBuckets: clean.filter(row => row.startupCpuTimeUs > 0).length, minutes: clean };
  }
  return { scope: 'script-version-minute', sampling: 'aggregate-sampled', roles };
}

// Optional evidence starts only after the three primary queries have settled.
export async function collectAnalyticsGroups(groups, collect) {
  const [workers, objects, storage] = await Promise.all([
    collect(groups.workers), collect(groups.objects), collect(groups.storage),
  ]);
  return { workers, objects, storage, startupMinutes: await collect(groups.startupMinutes) };
}

async function main() {
  const [filename, start, end, output] = process.argv.slice(2);
  const token = process.env.CLOUDFLARE_API_TOKEN;
  if (process.argv.length !== 6 || !token) throw Error('Protected analytics inputs required');
  const inventory = await protectedJson(resolve(filename));
  const groups = buildAnalyticsQueries(inventory, start, end);
  const workerVersions = Object.fromEntries(inventory.workers.map(({ role, versionId }) => [role, versionId]));
  const objectVersions = Object.fromEntries(Object.entries(namespaceOwnerRoles).map(([role, owner]) => [role, workerVersions[owner]]));
  const scope = { workers: 'script-version', objects: 'script-version', storage: 'namespace-window' };
  const collect = async query => {
    try { return (await queryCloudflare(query, token)).viewer.accounts[0]; }
    catch { return null; }
  };
  const { workers: workerMetrics, objects: objectMetrics, storage, startupMinutes } = await collectAnalyticsGroups(groups, collect);
  const workerRows = partitionInvocationMetrics(workerMetrics, workerVersions);
  const objectRows = partitionInvocationMetrics(objectMetrics, objectVersions);
  const stats = {
    start, end, scope, storage,
    workers: workerMetrics ? workerRows.accepted : null,
    objects: objectMetrics ? objectRows.accepted : null,
    startupMinutes: summarizeStartupMinutes(startupMinutes, workerVersions, start, end),
  };
  const mismatchedVersions = [
    ...workerRows.mismatched.map(role => `workers.${role}`),
    ...objectRows.mismatched.map(role => `objects.${role}`),
  ];
  const required = { workers: ['app'], objects: ['appOwner', 'talos', 'keto'], storage: ['appOwner', 'talos', 'keto'] };
  const missing = Object.entries(required).flatMap(([section, roles]) => roles.filter(role => !stats[section]?.[role]?.length).map(role => `${section}.${role}`));
  await writePrivateInventory(resolve(output), { ...stats, missing, mismatchedVersions });
  console.log(JSON.stringify({ workers: Boolean(stats.workers), objects: Boolean(stats.objects), storage: Boolean(stats.storage), startupMinuteGaps: Object.entries(stats.startupMinutes.roles).filter(([, row]) => row.status !== 'observed').map(([role]) => role), missing, mismatchedVersions }));
  if (missing.length || mismatchedVersions.length) process.exitCode = 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try { await main(); } catch { console.error('Protected hosted analytics unavailable.'); process.exitCode = 1; }
}

import { createHash } from 'node:crypto';
import { open, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const endpoint = 'https://api.cloudflare.com/client/v4/graphql';
const id = /^[a-f0-9]{32}$/;
const iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const query = `query KratosHyperdrive($account: string!, $config: string!, $from: Time!, $to: Time!) {
  viewer { accounts(filter: {accountTag: $account}) {
    queryGroups: hyperdriveQueriesAdaptiveGroups(limit: 1000,
      filter: {configId: $config, datetime_geq: $from, datetime_leq: $to}) {
      count dimensions { eventStatus cacheStatus }
    }
    successful: hyperdriveQueriesAdaptiveGroups(limit: 1,
      filter: {configId: $config, datetime_geq: $from, datetime_leq: $to, eventStatus: "complete"}) {
      count avg { connectionLatency queryLatency }
    }
    pool: hyperdrivePoolSizesAdaptiveGroups(limit: 1000,
      filter: {configId: $config, datetime_geq: $from, datetime_leq: $to}) {
      max { currentPoolSize maxPoolSize waitingClients }
      dimensions { coloCode }
    }
  }}
}`;

const numeric = value => Number.isFinite(value) && value >= 0;
const integer = value => Number.isSafeInteger(value) && value >= 0;
const timestamp = value => iso.test(value ?? '') && Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString() === value;
const invalid = () => new Error('Missing or invalid Hyperdrive analytics for the pinned window');

function summarize(account, config) {
  const { queryGroups, successful, pool } = account ?? {};
  if (!queryGroups?.length || queryGroups.length >= 1000 || !pool?.length || pool.length >= 1000 ||
      successful?.length !== 1 || !integer(successful[0]?.count) || successful[0].count === 0 ||
      !numeric(successful[0]?.avg?.queryLatency) || !numeric(successful[0]?.avg?.connectionLatency)) throw invalid();
  const counts = { queries: 0, errors: 0, cacheHits: 0 };
  for (const row of queryGroups) {
    const { eventStatus, cacheStatus } = row.dimensions ?? {};
    if (!integer(row.count) || !['complete', 'error'].includes(eventStatus) || typeof cacheStatus !== 'string') throw invalid();
    counts.queries += row.count;
    if (eventStatus === 'error') counts.errors += row.count;
    if (cacheStatus === 'hit') counts.cacheHits += row.count;
  }
  if (!integer(counts.queries) || counts.queries === 0) throw invalid();
  const max = { openConnections: 0, maxPoolSize: 0, waitingClients: 0 };
  for (const { max: row } of pool) {
    if (![row?.currentPoolSize, row?.maxPoolSize, row?.waitingClients].every(integer)) throw invalid();
    max.openConnections = Math.max(max.openConnections, row.currentPoolSize);
    max.maxPoolSize = Math.max(max.maxPoolSize, row.maxPoolSize);
    max.waitingClients = Math.max(max.waitingClients, row.waitingClients);
  }
  if (max.maxPoolSize === 0) throw invalid();
  return {
    configuration: createHash('sha256').update(config).digest('hex'),
    ...counts,
    successfulQuerySamples: successful[0].count,
    averageQueryMs: successful[0].avg.queryLatency,
    averageOriginConnectMs: successful[0].avg.connectionLatency,
    poolLocations: pool.length,
    ...max,
  };
}

export async function collectHyperdrive({ account, configurations, startedAt, finishedAt }, {
  token, fetcher = fetch, signal,
} = {}) {
  if (!id.test(account ?? '') || !Array.isArray(configurations) || configurations.length !== 2 ||
      !id.test(configurations[0] ?? '') || !id.test(configurations[1] ?? '') || configurations[0] === configurations[1] ||
      !timestamp(startedAt) || !timestamp(finishedAt) || startedAt >= finishedAt ||
      typeof token !== 'string' || !token.trim()) throw new Error('Expected a reviewed two-lane Hyperdrive window and analytics credential');

  const result = await Promise.all(configurations.map(async config => {
    try {
      const timeout = AbortSignal.timeout(20_000);
      const response = await fetcher(endpoint, {
        method: 'POST', redirect: 'error', signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
        headers: { 'content-type': 'application/json', authorization: 'Bearer ' + token },
        body: JSON.stringify({ query, variables: { account, config, from: startedAt, to: finishedAt } }),
      });
      if (!response.ok) throw invalid();
      const value = await response.json();
      const accounts = value?.data?.viewer?.accounts;
      if (value?.errors?.length || accounts?.length !== 1) throw invalid();
      return summarize(accounts[0], config);
    } catch {
      throw invalid();
    }
  }));
  return { startedAt, finishedAt, lanes: result };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    if (process.argv.length !== 4) throw new Error('Supply an analytics window file and new evidence file');
    const [, , input, output] = process.argv;
    const window = JSON.parse(await readFile(input, 'utf8'));
    const result = await collectHyperdrive(window, { token: process.env.CLOUDFLARE_API_TOKEN });
    const evidence = await open(output, 'wx', 0o600);
    try { await evidence.writeFile(JSON.stringify(result, null, 2) + '\n'); }
    finally { await evidence.close(); }
  } catch {
    console.error('Hyperdrive analytics evidence could not be collected for that window.');
    process.exitCode = 1;
  }
}

// Read-only account inventory. Absence from a current inventory cannot prove
// that a namespace was never transferred, deleted, or served by old code.
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const digest = value => createHash('sha256').update(value).digest('hex');
const maxBytes = 2 * 1024 * 1024;

export async function inventoryNamespaces({ account, token, worker, fetchPage = fetch }) {
  if (!/^[0-9a-f]{32}$/i.test(account ?? '') || !token ||
      !/^[a-z0-9][a-z0-9_-]{0,62}$/i.test(worker ?? '')) throw new Error('invalid inputs');
  const namespaces = new Map();
  let totalPages, totalCount, pageSize;
  for (let page = 1; page <= (totalPages ?? 1); page++) {
    if (page > 1000) throw new Error('too many pages');
    const url = `https://api.cloudflare.com/client/v4/accounts/${account}/workers/durable_objects/namespaces?page=${page}&per_page=100`;
    const response = await fetchPage(url, { headers: { authorization: `Bearer ${token}`, accept: 'application/json' }, redirect: 'error', signal: AbortSignal.timeout(30000) });
    if (!response.ok || !response.body || Number(response.headers.get('content-length') ?? 0) > maxBytes) throw new Error('inventory retrieval failed');
    const chunks = []; let size = 0;
    for await (const chunk of response.body) {
      size += chunk.byteLength;
      if (size > maxBytes) throw new Error('inventory response too large');
      chunks.push(chunk);
    }
    const data = JSON.parse(Buffer.concat(chunks, size));
    const info = data?.result_info;
    if (data?.success !== true || !Array.isArray(data.result) || !Number.isInteger(info?.page) || info.page !== page ||
        !Number.isInteger(info.per_page) || info.per_page < 1 || info.per_page > 100 ||
        !Number.isInteger(info.total_count) || info.total_count < 0 ||
        !Number.isInteger(info.count) || info.count !== data.result.length || info.count > info.per_page) throw new Error('invalid pagination');
    const pages = Math.max(1, Math.ceil(info.total_count / info.per_page));
    if (pages > 1000 || (info.total_pages !== undefined && info.total_pages !== pages &&
        !(info.total_count === 0 && info.total_pages === 0)) ||
        (page > 1 && (totalPages !== pages || totalCount !== info.total_count || pageSize !== info.per_page)) ||
        (page < pages && info.count !== info.per_page)) throw new Error('invalid pagination');
    totalPages = pages;
    totalCount = info.total_count;
    pageSize = info.per_page;
    for (const item of data.result) {
      if (!/^[0-9a-f]{32}$/i.test(item?.id ?? '') || typeof item.class !== 'string' || !item.class ||
          typeof item.script !== 'string' || !item.script || typeof item.use_sqlite !== 'boolean' || namespaces.has(item.id)) throw new Error('incomplete namespace inventory');
      namespaces.set(item.id, item);
    }
  }
  if (namespaces.size !== totalCount) throw new Error('incomplete namespace inventory');
  const matches = [...namespaces.values()].filter(item => item.script === worker).map(item => ({
    namespaceIdSha256: digest(item.id), className: item.class, sqlite: item.use_sqlite,
  })).sort((a, b) => a.namespaceIdSha256.localeCompare(b.namespaceIdSha256));
  return { result: 'observed', accountIdSha256: digest(account), workerName: worker, pages: totalPages,
    accountNamespaceCount: namespaces.size, matchingNamespaces: matches,
    scope: 'current inventory only; absence or empty storage does not prove namespace freshness, transfer history, or old-version drain' };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await inventoryNamespaces({ account: process.env.CLOUDFLARE_ACCOUNT_ID,
      token: process.env.CLOUDFLARE_API_TOKEN, worker: process.env.MAPI_HYDRA_ISSUER_WORKER });
    console.log(JSON.stringify(result));
  } catch {
    console.error('Hydra namespace inventory failed; response details suppressed.');
    process.exitCode = 1;
  }
}

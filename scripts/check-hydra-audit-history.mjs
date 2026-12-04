// Read-only, redacted audit search. A name match in retained logs is not a
// complete history of namespace identities, transfers, or in-flight events.
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const hash = value => createHash('sha256').update(value).digest('hex');
const maxBytes = 8 * 1024 * 1024;
export async function searchAuditHistory({ account, token, workers, since, before, fetchPage = fetch }) {
  if (!/^[0-9a-f]{32}$/i.test(account ?? '') || !token || !Array.isArray(workers) || workers.length !== 2 ||
      new Set(workers).size !== 2 || !workers.every(x => /^[a-z0-9][a-z0-9_-]{0,62}$/i.test(x)) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(since ?? '') || !/^\d{4}-\d{2}-\d{2}$/.test(before ?? '') || since >= before) throw Error('invalid inputs');
  const matches = [], cursors = new Set(); let cursor, examined = 0, pages = 0;
  for (;;) {
    if (++pages > 100) throw Error('page limit exceeded');
    const url = new URL(`https://api.cloudflare.com/client/v4/accounts/${account}/logs/audit`);
    url.search = new URLSearchParams({ since, before, limit: '1000', ...(cursor ? { cursor } : {}) });
    const response = await fetchPage(url, { headers: { authorization: `Bearer ${token}`, accept: 'application/json' }, redirect: 'error', signal: AbortSignal.timeout(60000) });
    if (!response.ok || !response.body || Number(response.headers.get('content-length') ?? 0) > maxBytes) throw Error('audit retrieval failed');
    const chunks = []; let size = 0;
    for await (const chunk of response.body) { size += chunk.byteLength; if (size > maxBytes) throw Error('audit response too large'); chunks.push(chunk); }
    const data = JSON.parse(Buffer.concat(chunks, size));
    if (data?.success !== true || !Array.isArray(data.result) || !data.result_info ||
        !Number.isInteger(data.result_info.count) || data.result_info.count !== data.result.length || data.result.length > 1000) throw Error('invalid audit page');
    examined += data.result.length;
    for (const entry of data.result) {
      const searchable = JSON.stringify({ raw: entry?.raw?.uri, resource: entry?.resource });
      for (const worker of workers) if (searchable.includes(worker)) {
        if (typeof entry.id !== 'string' || typeof entry.action?.time !== 'string' || typeof entry.action?.type !== 'string' || typeof entry.action?.result !== 'string') throw Error('incomplete matching audit entry');
        matches.push({ worker, entryIdSha256: hash(entry.id), time: entry.action.time, type: entry.action.type, result: entry.action.result });
      }
    }
    const next = data.result_info.cursor;
    // An empty page is not itself proof that there are no later records.
    // Follow a supplied cursor and fail closed on malformed or repeated ones.
    if (next === undefined || next === null || next === '') break;
    if (typeof next !== 'string' || cursors.has(next)) throw Error('invalid audit cursor');
    cursors.add(next); cursor = next;
  }
  return { result: 'observed', accountIdSha256: hash(account), since, before, pages, entriesExamined: examined, matches,
    scope: 'name matches in retained audit URI and resource fields only; does not prove namespace identity, transfer history, logging completeness, or old-version drain' };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.log(JSON.stringify(await searchAuditHistory({ account: process.env.CLOUDFLARE_ACCOUNT_ID, token: process.env.CLOUDFLARE_API_TOKEN,
      workers: [process.env.MAPI_HYDRA_APP_WORKER, process.env.MAPI_HYDRA_ISSUER_WORKER], since: process.env.MAPI_HYDRA_AUDIT_SINCE, before: process.env.MAPI_HYDRA_AUDIT_BEFORE })));
  } catch { console.error('Hydra audit history check failed; response details suppressed.'); process.exitCode = 1; }
}

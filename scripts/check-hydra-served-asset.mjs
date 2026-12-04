// Read-only check of the public login asset. A matching response does not
// identify the deployed Worker version or rule out routing/cache skew.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { assertMatchingCandidate } from '../src/workers/hydra-issuer/candidate-manifest.mjs';

let stage = 'configuration';
try {
  const origin = process.env.MAPI_HYDRA_ORIGIN, path = process.env.MAPI_HYDRA_CANDIDATE_MANIFEST;
  if (!origin || !path || process.env.MAPI_HYDRA_REMOTE_TEST !== '1') throw new Error('missing inputs');
  const target = new URL(origin);
  if (target.protocol !== 'https:' || target.origin !== origin || target.username || target.password || target.pathname !== '/' || target.search || target.hash || ['localhost', '127.0.0.1', '[::1]'].includes(target.hostname)) throw new Error('invalid origin');
  const bytes = await readFile(path), candidate = JSON.parse(bytes);
  assertMatchingCandidate(candidate, candidate);
  if (!/^[0-9a-f]{64}$/.test(candidate.artifacts['Login asset'] ?? '')) throw new Error('missing asset digest');
  if (candidate.inputs.qualificationOrigin !== undefined && candidate.inputs.qualificationOrigin !== origin) throw new Error('qualification origin mismatch');
  stage = 'asset retrieval';
  const response = await fetch(`${origin}/zitadel-login.mjs`, { redirect: 'error', signal: AbortSignal.timeout(30000) });
  if (response.status !== 200 || !response.body || Number(response.headers.get('content-length') ?? 0) > 4 * 1024 * 1024) throw new Error('asset unavailable');
  const hash = createHash('sha256'); let size = 0;
  for await (const chunk of response.body) {
    size += chunk.byteLength;
    if (size > 4 * 1024 * 1024) throw new Error('asset too large');
    hash.update(chunk);
  }
  stage = 'asset comparison';
  if (hash.digest('hex') !== candidate.artifacts['Login asset']) throw new Error('asset mismatch');
  console.log(JSON.stringify({ result: 'passed', candidateManifestSha256: createHash('sha256').update(bytes).digest('hex'), assetSha256: candidate.artifacts['Login asset'], bytes: size,
    scope: 'one served asset response only; version, binding, cache, routing and propagation not verified' }));
} catch {
  console.error(`Hydra served asset check failed during ${stage}; response details suppressed.`);
  process.exitCode = 1;
}

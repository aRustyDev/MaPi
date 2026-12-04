// Read-only verification of a selected public app bootstrap. Identity and token
// are provided through protected inputs; never print provider response bodies.
import { createHash } from 'node:crypto';
import { readFile, realpath } from 'node:fs/promises';
import { bootstrapTarget, checkBootstrap } from './hydra-bootstrap-provenance.mjs';
import { assertMatchingCandidate } from '../src/workers/hydra-issuer/candidate-manifest.mjs';

try {
  const env = process.env, pair = await realpath(env.MAPI_HYDRA_TEST_PAIR_DIR), prebuilt = await realpath(env.MAPI_HYDRA_PREBUILT_DIR);
  const paths = [env.MAPI_HYDRA_CANDIDATE_MANIFEST, `${prebuilt}/prebuilt-receipt.json`, `${prebuilt}/app-bootstrap.jsonc`, `${pair}/src/workers/hydra-issuer/wrangler.app-bootstrap.jsonc`];
  const inputs = await Promise.all(paths.map(p => readFile(p))), [manifestBytes, receiptBytes, configBytes, originalBytes] = inputs;
  const hash = bytes => createHash('sha256').update(bytes).digest('hex');
  const manifest = JSON.parse(manifestBytes), receipt = JSON.parse(receiptBytes), identity = JSON.parse(await readFile(env.MAPI_HYDRA_BOOTSTRAP_IDENTITIES));
  assertMatchingCandidate(manifest, manifest);
  if (receipt.candidateManifestSha256 !== hash(manifestBytes)) throw Error('candidate receipt mismatch');
  const stage = bootstrapTarget(manifest, receipt, configBytes, originalBytes, pair, identity);
  const result = await checkBootstrap({ manifest, stage, identity, token: env.CLOUDFLARE_API_TOKEN });
  const after = await Promise.all(paths.map(p => readFile(p)));
  if (after.some((bytes, index) => hash(bytes) !== hash(inputs[index]))) throw Error('local evidence changed');
  console.log(JSON.stringify({ result: 'passed', candidateManifestSha256: hash(manifestBytes), prebuiltReceiptSha256: hash(receiptBytes), ...result,
    scope: 'selected bootstrap deployment, version modules, bindings and current namespace inventory; secret values, namespace history, route propagation and served assets require separate checks' }));
} catch { console.error('Bootstrap provenance check failed; response details suppressed.'); process.exitCode = 1; }

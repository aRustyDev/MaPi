import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { sha256 } from '../src/workers/hydra-issuer/candidate-manifest.mjs';

const files = [
  'scripts/hydra-qualification-inputs.mjs', 'scripts/test-hydra-hosted-qualified.mjs', 'scripts/hydra-qualification-bracket.mjs',
  'scripts/test-hydra-hosted-rp.mjs', 'scripts/hydra-qualification-client-intent.mjs', 'scripts/check-hydra-live-deployments.mjs', 'scripts/check-hydra-version-modules.mjs',
  'scripts/hydra-version-modules.mjs', 'scripts/check-hydra-version-bindings.mjs', 'scripts/hydra-version-bindings.mjs',
  'scripts/check-hydra-namespace-inventory.mjs', 'scripts/check-hydra-served-asset.mjs',
  'src/workers/hydra-issuer/candidate-manifest.mjs', 'src/workers/hydra-issuer/upload-size.mjs',
];

// Labels are stable and exclude machine-specific paths and credentials.
export async function qualificationInputFingerprint(pair, candidate) {
  const inputs = [['candidate', candidate],
    ['app-config', resolve(pair, 'src/workers/hydra-issuer/wrangler.app-isolated.jsonc')],
    ['issuer-config', resolve(pair, 'src/workers/hydra-issuer/wrangler.jsonc')], ...files.map(path => [path, path])];
  const hashes = await Promise.all(inputs.map(async ([label, path]) => [label, await sha256(path)]));
  return createHash('sha256').update(JSON.stringify(hashes)).digest('hex');
}

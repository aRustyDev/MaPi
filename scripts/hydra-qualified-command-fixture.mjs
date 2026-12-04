// Test-only preload: simulate child processes for the qualification CLI.
// This is never loaded by the qualification runner on its own.
import childProcess from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, readFileSync } from 'node:fs';
import { EventEmitter } from 'node:events';
import { syncBuiltinESMExports } from 'node:module';
import { PassThrough } from 'node:stream';

let deploymentCalls = 0;
childProcess.spawn = (_binary, args, options) => {
  const script = args[0], env = options.env, isRP = script.endsWith('/test-hydra-hosted-rp.mjs');
  appendFileSync(process.env.TEST_TRACE_PATH, `${script}\n`);
  const proc = new EventEmitter(); proc.stdout = new PassThrough(); proc.stderr = new PassThrough(); proc.kill = () => {};
  let code = env.MAPI_HYDRA_APP_WORKER === process.env.TEST_EXPECTED_APP && env.MAPI_HYDRA_ISSUER_WORKER === process.env.TEST_EXPECTED_ISSUER ? 0 : 1, result;
  const isDeployment = script.endsWith('/check-hydra-live-deployments.mjs');
  if (isDeployment) deploymentCalls++;
  if (isRP) {
    if (env.CLOUDFLARE_API_TOKEN || env.MAPI_OPERATOR_TOKEN !== process.env.MAPI_OPERATOR_TOKEN) code = 1;
    result = { result: 'passed', environment: 'hosted', candidateManifestSha256: env.MAPI_HYDRA_EXPECTED_MANIFEST_SHA256,
      runnerSha256: createHash('sha256').update(readFileSync(script)).digest('hex'), loginConsent: true, s256: true, scopedRevocation: true,
      managedLogout: true, idToken: 'RS256 verified', concurrentRefresh: { requests: 8, released: 1, secret: 'do-not-copy' },
      largeGrantRevocation: env.MAPI_HYDRA_LARGE_GRANT_TEST === '1' ? { grants: 128, revoked: 1, neighboringRefreshes: 127 } : null };
    if (process.env.TEST_BRACKET_CASE === 'rp-fail') code = 1;
  } else {
    if (!env.CLOUDFLARE_API_TOKEN || env.MAPI_OPERATOR_TOKEN || env.MAPI_HYDRA_TEST_USER_FILE) code = 1;
    result = { result: isDeployment ? 'observed' : 'passed', candidateManifestSha256: env.MAPI_HYDRA_EXPECTED_MANIFEST_SHA256,
      sample: isDeployment && deploymentCalls === 2 && process.env.TEST_BRACKET_CASE === 'changed' ? 'changed' : 'stable' };
    if (isDeployment && deploymentCalls === 1 && process.env.TEST_BRACKET_CASE === 'preflight-fail') code = 1;
  }
  process.nextTick(() => {
    proc.stdout.end(`${JSON.stringify(result)}\n`); proc.stderr.end('synthetic-sensitive-diagnostic');
    setImmediate(() => proc.emit('close', code));
  });
  return proc;
};
syncBuiltinESMExports();

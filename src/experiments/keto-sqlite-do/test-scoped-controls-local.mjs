// Run serially so each adverse control owns a fresh local runtime and storage.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const runner = fileURLToPath(new URL('./test-scoped-local.mjs', import.meta.url));
const expected = {
  'pre-denial': 'access before scope denial',
  misroute: 'observer access mismatch',
  'deferred-deny': 'access before scope denial',
  'deferred-allow': 'observer access mismatch',
  'deferred-observed': 'witness count mismatch',
  alternate: 'access before scope denial',
  'raw-alias': 'unattributed graph access',
  'lookup-throws': 'access before scope denial',
  'drain-timeout': 'witness timeout',
  'observer-sync-reject': 'witness write failed',
  'observer-sync-timeout': 'witness timeout',
  'graph-sync-reject': 'witness write failed',
  'graph-sync-timeout': 'witness timeout',
};
for (const [mode, reason] of Object.entries(expected)) {
  const { status, stdout, stderr } = spawnSync(process.execPath, [runner, mode], { encoding: 'utf8' });
  const reasons = stderr.split('\n').filter(line => Object.values(expected).includes(line) ||
    ['observer count mismatch', 'witness receipt mismatch', 'witness receipt missing'].includes(line));
  const passed = status === 1 && reasons.length === 1 && reasons[0] === reason &&
    stderr.includes('Error: scoped fixture validation failed') && !stderr.includes('cleanup pending') &&
    !stderr.includes('unsafe local capture') && !stdout.includes('keto.fixture.summary');
  console.log(JSON.stringify({ mode, status, reasons, passed }));
  if (!passed) process.exitCode = 1;
}

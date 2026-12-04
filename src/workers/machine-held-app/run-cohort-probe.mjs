import { resolve } from 'node:path';
import { run } from '../../../scripts/talos-load-runner.mjs';
import { createLoadFixture } from './load-fixture.mjs';

// This diagnostic reports the smaller measured cohort. Approval of a release
// limit remains a separate decision recorded on #199.
try {
  if (process.argv.length !== 3 || process.argv[2] !== '--private-cohort-probe') throw Error('Explicit diagnostic target required');
  const result = await run(createLoadFixture({ configuredKeyCount: 1000 }), {
    keyCount: 1000, rate: 3, durationSeconds: 300, qualificationTimeoutMs: 60_000,
    scheduleEvidencePath: resolve('.mapi/held-deploy-check/cohort-199-schedule.json'),
  });
  console.log(JSON.stringify(result, null, 2));
  if (!result.passed) process.exitCode = 1;
} catch { console.error('Private cohort probe could not finish. Check the protected fixture diagnostics.'); process.exitCode = 1; }

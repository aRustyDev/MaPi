import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { aggregateProfile, runMixedLoad } from './mixed-scheduler.mjs';

// Adapters own fixture setup and must reject unsuccessful or incorrect responses.
const [adapterPath, seconds = '1800', limit = '16'] = process.argv.slice(2);
if (!adapterPath || !/^\d+$/.test(seconds) || !/^\d+$/.test(limit)) {
  console.error('Usage: node mixed-load.mjs ADAPTER_MODULE [SECONDS] [MAX_OUTSTANDING]');
  process.exit(2);
}
try {
  const adapter = await import(pathToFileURL(resolve(adapterPath)).href);
  const result = await runMixedLoad({ operations: aggregateProfile(adapter), durationMs: Number(seconds) * 1000, maxOutstanding: Number(limit) });
  console.log(JSON.stringify(result));
  if (Object.values(result.operations).some((m) => m.errors || m.skipped)) process.exitCode = 1;
} catch {
  // Never print adapter errors, paths, request bodies, or credentials.
  console.error('Mixed load failed to start or complete.');
  process.exitCode = 1;
}

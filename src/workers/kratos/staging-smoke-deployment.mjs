import { execFileSync } from 'node:child_process';

export function stagingWorkers(lane = process.env.KRATOS_STAGING_LANE) {
  if (lane !== undefined && lane !== 'secondary') throw new Error('Invalid private staging lane');
  const prefix = lane === 'secondary' ? 'mapi-kratos-staging-secondary' : 'mapi-kratos-staging';
  return { engine: prefix + '-engine', ingress: prefix + '-ingress', verifier: 'mapi-kratos-staging-verifier' };
}

// Wrangler emits deployments ordered by created_on, oldest first.
export function activeVersion(output) {
  let deployments;
  try { deployments = JSON.parse(output); } catch { throw new Error('Invalid deployment observation'); }
  if (!Array.isArray(deployments) || !deployments.length) throw new Error('No deployment observation');
  const latest = deployments.at(-1);
  if (!latest || !Array.isArray(latest.versions)) throw new Error('Invalid active deployment');
  if (latest.versions.some(item => !item || typeof item.percentage !== 'number' || !Number.isFinite(item.percentage) || item.percentage < 0 || item.percentage > 100)) throw new Error('Invalid deployment traffic');
  const active = latest.versions.filter(item => item.percentage > 0);
  if (active.length !== 1 || active[0].percentage !== 100 || typeof active[0].version_id !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(active[0].version_id)) throw new Error('Expected one active version at 100 percent');
  return active[0].version_id.toLowerCase();
}
export function observeVersion(binary, config, worker = 'mapi-kratos-staging-engine') {
  let output;
  try { output = execFileSync(binary, ['deployments', 'list', '--config', config, '--name', worker, '--json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 30000 }); } catch { throw new Error('Worker deployment observation failed'); }
  return activeVersion(output);
}
export function assertTransition(before, after, expected) {
  if (expected === 'redeploy' && before === after) throw new Error('Redeploy did not activate a distinct version');
  if (expected === 'rollback' && before !== after) throw new Error('Rollback did not restore the initial version');
}

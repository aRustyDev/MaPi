import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const format = 'mapi-hydra-runtime-observations-v1';
const limits = {
  firstDiscoveryMs: 5_000,
  sequentialDiscoveryP95Ms: 2_000,
  sequentialRefreshP95Ms: 3_000,
  confirmedMemoryResets: 0,
  exclusiveUploadBytes: 55 * 1024 * 1024,
};
const outcomes = ['success', 'http-error', 'transport-error', 'canceled'];

export function workloadPlan() {
  const schedule = [];
  function addPhase(phase, count, concurrency, routes) {
    for (let index = 0; index < count; index += 1) {
      schedule.push({
        id: `${phase}/${index + 1}`,
        phase,
        batch: Math.floor(index / concurrency) + 1,
        concurrency,
        route: routes[index % routes.length],
      });
    }
  }

  addPhase('first-discovery', 1, 1, ['discovery']);
  for (const route of ['discovery', 'jwks', 'refresh']) {
    addPhase(`sequential-${route}`, 12, 1, [route]);
  }
  for (const concurrency of [1, 2, 4]) {
    addPhase(`mixed-${concurrency}`, 20, concurrency, ['discovery', 'jwks']);
  }
  return { format, limits, schedule };
}

function validateObservations(input, plan) {
  if (input?.format !== format || !['synthetic', 'hosted-staging'].includes(input.scope) ||
      !Array.isArray(input.observations) || !input.uploadBytes) {
    throw new Error('Missing observation format, scope, uploads or case rows');
  }
  function countOrMissing(value, minimum) {
    return value === null || (Number.isSafeInteger(value) && value >= minimum);
  }
  if (!countOrMissing(input.confirmedMemoryResets, 0) ||
      !countOrMissing(input.uploadBytes.app, 1) ||
      !countOrMissing(input.uploadBytes.issuer, 1)) {
    throw new Error('Memory reset count and upload byte bounds must be integers or null');
  }
  const plannedIds = new Set(plan.schedule.map(({ id }) => id));
  const observed = new Map();
  for (const row of input.observations) {
    if (!plannedIds.has(row?.id) || observed.has(row.id) || !outcomes.includes(row.outcome) ||
        !Number.isFinite(row.elapsedMs) || row.elapsedMs < 0) {
      throw new Error('Unexpected case ID, duplicate case, invalid outcome or invalid elapsed time');
    }
    observed.set(row.id, row);
  }
  return observed;
}

function latency(plan, observed, phase, quantile) {
  const rows = plan.schedule.filter((item) => item.phase === phase)
    .map(({ id }) => observed.get(id));
  if (rows.some((row) => row?.outcome !== 'success')) return null;
  const ordered = rows.map(({ elapsedMs }) => elapsedMs).sort((a, b) => a - b);
  return ordered[Math.ceil(ordered.length * quantile) - 1];
}

function check(metric, value, limit, exclusive = false) {
  let status = 'missing';
  if (value !== null) {
    const withinLimit = exclusive ? value < limit : value <= limit;
    status = withinLimit ? 'within-limit' : 'exceeded';
  }
  return { metric, value, limit, operator: exclusive ? '<' : '<=', status };
}

export function scoreWorkload(input) {
  const plan = workloadPlan();
  const observed = validateObservations(input, plan);
  const missing = plan.schedule.filter(({ id }) => !observed.has(id)).map(({ id }) => id);
  const unsuccessful = plan.schedule
    .filter(({ id }) => observed.has(id) && observed.get(id).outcome !== 'success')
    .map(({ id }) => ({ id, outcome: observed.get(id).outcome }));
  const checks = [
    check('firstDiscoveryMs', latency(plan, observed, 'first-discovery', 1), limits.firstDiscoveryMs),
    check('sequentialDiscoveryP95Ms', latency(plan, observed, 'sequential-discovery', 0.95), limits.sequentialDiscoveryP95Ms),
    check('sequentialRefreshP95Ms', latency(plan, observed, 'sequential-refresh', 0.95), limits.sequentialRefreshP95Ms),
    check('confirmedMemoryResets', input.confirmedMemoryResets, limits.confirmedMemoryResets),
    check('appUploadBytes', input.uploadBytes.app, limits.exclusiveUploadBytes, true),
    check('issuerUploadBytes', input.uploadBytes.issuer, limits.exclusiveUploadBytes, true),
  ];
  return {
    scope: input.scope,
    planned: plan.schedule.length,
    collected: observed.size,
    missing,
    unsuccessful,
    checks,
    workloadChecksPassed: missing.length === 0 && unsuccessful.length === 0 &&
      checks.every(({ status }) => status === 'within-limit'),
  };
}

export function syntheticObservations() {
  return {
    format,
    scope: 'synthetic',
    confirmedMemoryResets: 0,
    uploadBytes: { app: 54_000_000, issuer: 57_000_000 },
    observations: workloadPlan().schedule.map(({ id }, index) => ({
      id,
      outcome: 'success',
      elapsedMs: 200 + index,
    })),
  };
}

async function main(args) {
  const [command, path] = args;
  if (args.length === 1 && command === 'plan') {
    return workloadPlan();
  }
  if (args.length === 1 && command === 'demo') {
    return scoreWorkload(syntheticObservations());
  }
  if (args.length === 2 && command === 'score') {
    return scoreWorkload(JSON.parse(await readFile(path, 'utf8')));
  }
  throw new Error('Usage: node workload.mjs plan | demo | score <observations.json>');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await main(process.argv.slice(2));
    console.log(JSON.stringify(result, null, 2));
    if (result.workloadChecksPassed === false) process.exitCode = 1;
  } catch {
    console.error('Workload input or command invalid. Use plan, demo, or score <observations.json>.');
    process.exitCode = 1;
  }
}

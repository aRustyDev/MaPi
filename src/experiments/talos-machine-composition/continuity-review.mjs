// ADR 0018 diagnostic. This cannot authorize W-006, even on a fully green series.
import assert from 'node:assert/strict';
import { isDeepStrictEqual as equal } from 'node:util';
import { compareNarrowed, compareQuiet } from './compare-registry.mjs';

const order = ['short','nine','ten','eleven','quiet','repeat'];
export function reviewContinuity(samples, pin) {
  // Keep both original comparisons. They enforce the build, denial matrix,
  // authority, expected starts and complete load accounting for each arm.
  const strict = new Map([...compareNarrowed(samples), ...compareQuiet(samples)]
    .map(verdict => [verdict.name, verdict]));
  let previous = -Infinity;
  return order.map(name => {
    const row = samples[name];
    const start = Date.parse(row.loadStartedAt);
    const end = Date.parse(row.loadDrainedAt);
    assert.ok(start > previous && end > start, 'overlapping or missing sample: ' + name);
    // A count-only fixture can claim a full quiet interval while its
    // recorded drain precedes the end of the offered load.
    assert.ok(end - start >= row.load.durationMs, 'truncated load window: ' + name);
    previous = end;
    const {passed, complete, owners} = strict.get(name);
    const exact = ['source','runtime','artifacts'].every(k => equal(row[k],pin[k]));
    const lifetime = row.registryLifetime;
    const expected = lifetime === 'same-instance' ? 'stable'
      : lifetime === 'reconstructed' ? 'registry-boot-changed' : null;
    const consistent = expected !== null && owners.every(value => value === expected);
    const op = row.load.operations.verify;
    const accounted = equal(op.skips, { late: 0, stopped: 0, serialized: 0, capacity: 0 });
    const durable = equal(row.durableRegistry, {
      complete: true, schemaUnchanged: true, routesUnchanged: true,
    });
    const recovered = equal(row.postDrain, {
      allowed: 2, foreign: 401, withdrawn: 403, neighbor: 200, deniedStateUnchanged: true,
    });
    const proposed = exact && complete && accounted && consistent && durable && recovered;
    return { name, lifetime, strict: passed, proposed, exact, complete, accounted,
      consistent, durable, recovered, hostedQualified: false };
  });
}

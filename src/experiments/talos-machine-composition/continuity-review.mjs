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

// Offline ADR 0018 witness. Each project supplies its independently recorded
// authority snapshot bracketing the exact window. Require complete ordered
// archive pages, including unchanged audit high-water marks between snapshots.
// The caller must obtain its pins separately from the archive being examined.
export async function reviewArchive(samples, pin, anchors, readPage) {
  const windows = reviewContinuity(samples, pin);
  assert.ok(Array.isArray(anchors), 'owner anchor list');
  assert.equal(anchors.length, order.length * 2, 'two owner anchors per window');
  // Freeze the independent evidence before the first asynchronous page read.
  // The archive reader must never be able to change either side of the comparison.
  const expected = Array.from(anchors, (anchor, index) => {
    assert.ok(anchor && typeof anchor === 'object', 'missing owner anchor');
    const window = windows[Math.floor(index / 2)];
    assert.ok(window.proposed, 'incomplete sample');
    assert.deepEqual(Object.keys(anchor).sort(), ['auditHead','generation','ownerBoot','project','release']);
    assert.equal(anchor.project, index % 2);
    assert.equal(anchor.release, pin.source.revision);
    assert.match(anchor.ownerBoot, /^[0-9a-f]{64}$/);
    assert.ok(Number.isSafeInteger(anchor.generation) && anchor.generation > 0);
    assert.ok(Number.isSafeInteger(anchor.auditHead) && anchor.auditHead >= 0);
    const sample = samples[window.name];
    return { name:window.name, start:sample.loadStartedAt, end:sample.loadDrainedAt,
      before:{...anchor}, after:{...anchor} };
  });
  let index = 0, cursor = null;
  const seen = new Set();
  do {
    const page = await readPage(cursor);
    assert.ok(Array.isArray(page?.entries) && page.entries.length > 0, 'missing archive page');
    for (const entry of page.entries) {
      assert.ok(index < expected.length && equal(entry, expected[index]),
        'archive does not match the pinned window and owner');
      index++;
    }
    cursor = page.next;
    if (cursor !== null) {
      assert.ok(typeof cursor === 'string' && cursor.length > 0 && !seen.has(cursor), 'invalid archive continuation');
      seen.add(cursor);
    }
  } while (cursor !== null);
  assert.equal(index, expected.length, 'truncated archive');
  return { checked: index, pages: seen.size + 1, hostedQualified: false };
}

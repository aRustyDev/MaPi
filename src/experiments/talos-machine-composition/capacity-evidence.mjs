import { isDeepStrictEqual } from 'node:util';

export function capacityEvidence(initial, row, expectedStarts) {
  const expected = structuredClone(initial);
  expected.owner.handlerStarts += expectedStarts;
  const sameBoot = row.owner.bootId === initial.owner.bootId;
  const stable = isDeepStrictEqual(row, expected);
  return { stableStateAndExpectedStarts: stable,
    ...(!stable ? { mismatch: { registry: !isDeepStrictEqual(row.registry, expected.registry), owner: !isDeepStrictEqual(row.owner, expected.owner) } } : {}),
    starts: sameBoot ? row.owner.handlerStarts - initial.owner.handlerStarts : null,
    changes: sameBoot ? row.owner.changes - initial.owner.changes : null,
    auditEvents: sameBoot ? row.owner.auditEvents - initial.owner.auditEvents : null };
}

import { isDeepStrictEqual } from 'node:util';

export function capacityEvidence(initial, row, expectedStarts) {
  const expected = structuredClone(initial);
  expected.owner.handlerStarts += expectedStarts;
  const sameBoot = row.owner.bootId === initial.owner.bootId;
  const stable = isDeepStrictEqual(row, expected);
  const registryMismatch = !isDeepStrictEqual(row.registry, expected.registry);
  // Preserve the full equality gate. Only fixed boolean labels may leave the fixture.
  const changed = field => !isDeepStrictEqual(row.registry?.[field], expected.registry?.[field]);
  return { stableStateAndExpectedStarts: stable,
    ...(!stable ? { mismatch: { registry: registryMismatch, owner: !isDeepStrictEqual(row.owner, expected.owner) } } : {}),
    ...(registryMismatch ? { registryMismatch: {
      boot: changed('bootId'), changes: changed('changes'), schema: changed('schemaDigest'),
    } } : {}),
    starts: sameBoot ? row.owner.handlerStarts - initial.owner.handlerStarts : null,
    changes: sameBoot ? row.owner.changes - initial.owner.changes : null,
    auditEvents: sameBoot ? row.owner.auditEvents - initial.owner.auditEvents : null };
}

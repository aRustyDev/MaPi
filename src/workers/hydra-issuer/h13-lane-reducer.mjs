// Offline evidence control. This never changes token, authorization, or retry behavior.
// The producer must bind every run and lane to the same independently reviewed
// fixture revision and observed epoch; missing proof cannot become a denial.
const kinds = new Set(['independent', 'code', 'shared-refresh', 'concurrent-refresh']);
const isId = value => typeof value === 'string' && /^[a-zA-Z0-9._-]{1,80}$/.test(value);

export function reduceLanes(input, expected) {
  const { kind, revision, epoch, schedule, lanes } = input ?? {};
  if (!kinds.has(kind) || !/^[a-f0-9]{40}$/.test(revision ?? '') ||
      !Number.isSafeInteger(epoch) || epoch < 1 || !isId(schedule) || !Array.isArray(lanes) || lanes.length !== 8 ||
      !expected || expected.kind !== kind || expected.revision !== revision || expected.epoch !== epoch ||
      expected.schedule !== schedule || !Array.isArray(expected.lanes) || expected.lanes.length !== 8)
    throw Error('invalid run evidence');
  const expectedById = new Map();
  for (const entry of expected.lanes) {
    if (!entry || !Number.isInteger(entry.id) || entry.id < 0 || entry.id > 7 || expectedById.has(entry.id) ||
        !isId(entry.grant) || !isId(entry.correlation) || !['active', 'inactive', 'unavailable', 'quarantine-unconfirmed', 'suppressed'].includes(entry.authority) ||
        !['observed', 'durable-closure'].includes(entry.basis)) throw Error('invalid expected schedule');
    expectedById.set(entry.id, entry);
  }
  const seen = new Set();
  let unavailable = 0, released = 0;
  for (const lane of lanes) {
    if (!lane || !Number.isInteger(lane.id) || lane.id < 0 || lane.id > 7 || seen.has(lane.id) ||
        lane.revision !== revision || lane.epoch !== epoch || !isId(lane.correlation) ||
        !['observed', 'durable-closure'].includes(lane.basis) ||
        ![200, 400, 503].includes(lane.status) || typeof lane.released !== 'boolean')
      throw Error('missing, duplicate, stale or unverifiable lane evidence');
    const target = expectedById.get(lane.id);
    if (!target || lane.grant !== target.grant || lane.correlation !== target.correlation ||
        lane.authority !== target.authority || lane.basis !== target.basis)
      throw Error('lane does not match selected schedule');
    seen.add(lane.id);
    if (lane.released !== (lane.status === 200) || (lane.id !== 0 && lane.released))
      throw Error('unexpected credential release');
    if (lane.basis === 'durable-closure') {
      // Only a matching, observed exact-grant closure may suppress a call.
      const proof = lane.closure;
      if (kind === 'independent' || lane.id === 0 || lane.status !== 400 ||
          !proof || proof.verified !== true || proof.epoch !== epoch ||
          proof.revision !== revision || !isId(proof.grant) || proof.grant !== lane.grant ||
          proof.cleanupEpoch !== epoch || proof.wakeup !== true || lane.authority !== 'suppressed')
        throw Error('unverified closure');
      if (kind === 'code' && lane.id === 1 &&
          (target.lostReply !== true || proof.lostReply !== true || proof.receiptCorrelation !== lane.correlation))
        throw Error('first code reuse requires a matching lost-reply receipt');
    } else {
      if (!['active', 'inactive', 'unavailable', 'quarantine-unconfirmed'].includes(lane.authority) ||
          (lane.status === 200 && lane.authority !== 'active') ||
          (lane.status === 503 && !['unavailable', 'quarantine-unconfirmed'].includes(lane.authority)) ||
          (lane.status === 400 && !['active', 'inactive'].includes(lane.authority)))
        throw Error('contradictory terminal observation');
    }
    unavailable += Number(lane.status === 503);
    released += Number(lane.released);
  }
  if (new Set(lanes.map(lane => lane.correlation)).size !== 8) throw Error('duplicate correlation');
  return { kind, unavailable, released, withinLimit: unavailable <= 1 };
}

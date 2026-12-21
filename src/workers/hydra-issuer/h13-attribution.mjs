// Derive the narrowest conclusion supported by call evidence alone.
// The injected fault name is deliberately unavailable to this classifier.
export function boundary({ session, result, registry, owner }) {
  if (registry === 0 && owner === 0 && session === 'not_called' && result === 'unavailable')
    return 'no-session-call';
  if (registry === 1 && owner === 0 && session === 'unavailable' && result === 'unavailable')
    return 'registry-unavailable';
  if (registry !== 1 || owner !== 1) throw Error('inconsistent authority calls');
  if (session === 'unavailable' && result === 'unavailable') return 'owner-path-unavailable';
  if (session === 'active' && result === 'unavailable') return 'reply-unconfirmed';
  if (session === 'active' && result === 'active') return 'active';
  if (session === 'inactive' && result === 'inactive') return 'inactive';
  throw Error('inconsistent authority results');
}

export function attribution(rows) {
  const counts = {};
  const lanes = new Set();
  for (const {lane, phase, stages, status, released, quarantined} of rows) {
    if (!Number.isSafeInteger(lane) || lane < 0 || lane > 7 || lanes.has(lane) ||
        phase !== (lane === 0 ? 'post_commit' : 'reuse') ||
        stages.length !== (lane === 0 ? 2 : 1) || released !== 0 || quarantined !== 1)
      throw Error('incomplete or unsafe authority evidence');
    lanes.add(lane);
    for (const [index, stage] of stages.entries()) {
      const initial = index === 0 && lane === 0;
      if (stage.slot !== lane * 2 + index || stage.phase !== (initial ? 'initial' : phase))
        throw Error('misrouted authority observation');
      const key = boundary(stage);
      if (initial && key !== 'active') throw Error('unexpected initial outcome');
      if (!initial && status !== (key === 'inactive' ? 400 : 503))
        throw Error('unexpected denial');
      counts[key] = (counts[key] || 0) + 1;
    }
  }
  if (lanes.size !== 8) throw Error('missing lane');
  return counts;
}

// Only the loopback transport supplies this observation. Preserve the
// original unconfirmed boundary when working from issuer/session logs.
export function replyEvidence(stages) {
  const counts = { rejected: 0, pending: 0 };
  for (const stage of stages) {
    const kind = boundary(stage);
    if (kind === 'reply-unconfirmed') {
      if (!['pending', 'rejected'].includes(stage.settlement)) throw Error('missing transport evidence');
      counts[stage.settlement]++;
    } else if (stage.settlement !== (kind === 'no-session-call' ? 'not-called' : 'fulfilled')) {
      throw Error('inconsistent transport evidence');
    }
  }
  return counts;
}

// Count only terminal outcomes that returned 503. Intermediate successful
// checks remain useful evidence but are not extra unavailable responses.
export function unavailableByBoundary(rows) {
  attribution(rows);
  const counts = {};
  for (const row of rows) {
    // Older evidence may omit the acknowledgement. When present, require
    // the actual boolean and agreement with the final observed call.
    if (row.quarantineAcknowledged !== undefined && typeof row.quarantineAcknowledged !== 'boolean')
      throw Error('invalid quarantine acknowledgement');
    for (const field of ['registry','owner','session','result']) {
      if (Object.hasOwn(row,field) && row[field] !== row.stages.at(-1)[field])
        throw Error('contradictory terminal authority evidence');
    }
    if (row.status !== 503) continue;
    const key = boundary(row.stages.at(-1));
    // Active Session evidence alone does not identify a failed quarantine.
    // Keep historical rows without an acknowledgement unattributed.
    const cause = key === 'active' && row.quarantineAcknowledged === false
      ? 'quarantine-unconfirmed' : key;
    counts[cause] = (counts[cause] || 0) + 1;
  }
  return counts;
}

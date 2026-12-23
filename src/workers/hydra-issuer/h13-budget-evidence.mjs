// Offline accounting of observed fixture responses; never decides authorization.
// Labels from the injected schedule cannot establish a call that was suppressed.
export function budgetEvidence({ statuses, authority, reuseChecks, tokenResponses, after }) {
  if (!Array.isArray(statuses) || statuses.length !== 8 ||
      statuses.some(status => ![200, 400, 503].includes(status)) ||
      !Array.isArray(authority) || !Number.isInteger(reuseChecks) || reuseChecks < 0 || reuseChecks > 7 ||
      !Number.isInteger(tokenResponses) || tokenResponses < 0 ||
      !after || !Number.isInteger(after.released) || after.released < 0)
    throw Error('invalid H13 evidence');
  const slots = authority.map(row => row?.slot);
  if (slots.some(slot => !Number.isInteger(slot) || slot < 0 || slot > 14 || (slot > 1 && slot % 2 !== 0)) ||
      new Set(slots).size !== slots.length || !slots.includes(0) || !slots.includes(1) ||
      slots.filter(slot => slot > 1).length !== reuseChecks)
    throw Error('uncorrelated authority observations');
  const unavailable = statuses.filter(status => status === 503).length;
  return {
    statuses: [...statuses], unavailable, withinLimit: unavailable <= 1,
    initialUnavailable: Number(statuses[0] === 503),
    reuseUnavailable: statuses.slice(1).filter(status => status === 503).length,
    observedReuseChecks: reuseChecks,
    unobservedReuseChecks: 7 - reuseChecks,
    tokenResponses, released: after.released,
  };
}

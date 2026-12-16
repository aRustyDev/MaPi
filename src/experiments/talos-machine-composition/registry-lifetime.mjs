// Report only fixed classifications. Neither constructor nor boot identifiers
// leave the loopback fixture. A mismatch never relaxes the original gate.
export function registryLifetime(first, last, owners) {
  const sameRegistry = pair => pair.length === 2 && typeof pair[0] === 'string' &&
    pair[0].length > 0 && pair[0] === pair[1];
  if (!sameRegistry(first) || !sameRegistry(last) || owners.length !== 2 ||
      owners.some(row => row.observationUnavailable)) return 'incomplete';
  const changed = first[0] !== last[0];
  const boots = owners.map(row => row.registryMismatch?.boot ??
    (row.stableStateAndExpectedStarts === true ? false : undefined));
  if (!boots.every(boot => boot === changed)) return 'inconsistent';
  return changed ? 'reconstructed' : 'same-instance';
}

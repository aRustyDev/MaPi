// Report only fixed classifications. Neither constructor nor boot identifiers
// leave the loopback fixture. A mismatch never relaxes the original gate.
export function registryLifetime(first, last, owners) {
  const sameRegistry = pair => Array.isArray(pair) && pair.length === 2 && typeof pair[0] === 'string' &&
    pair[0].length > 0 && pair[0] === pair[1];
  // Array iteration skips holes. Require a real observation from each
  // owner before interpreting boot evidence, including on sparse input.
  if (!sameRegistry(first) || !sameRegistry(last) || !Array.isArray(owners) ||
      owners.length !== 2 || [0,1].some(i => !Object.hasOwn(owners,i) ||
        !owners[i] || owners[i].observationUnavailable)) return 'incomplete';
  if (owners.some(row => row.stableStateAndExpectedStarts === true && row.registryMismatch))
    return 'inconsistent';
  const changed = first[0] !== last[0];
  const boots = owners.map(row => row.registryMismatch?.boot ??
    (row.stableStateAndExpectedStarts === true ? false : undefined));
  if (!boots.every(boot => boot === changed)) return 'inconsistent';
  return changed ? 'reconstructed' : 'same-instance';
}

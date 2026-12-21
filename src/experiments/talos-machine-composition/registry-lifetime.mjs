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

// Compare only the two routes and the schema already sampled by the fixture.
// A match is not proof of no writes: SQLite total_changes is connection-local
// and cannot span a reconstructed object. Raw route values remain private.
export function durableRegistryInvariants(before, observations, firstRoutes, lastRoutes) {
  const validRoute = route => route && typeof route === 'object' &&
    typeof route.project_id === 'string' && route.project_id.length > 0 &&
    typeof route.object_name === 'string' && route.object_name.length > 0 &&
    route.state === 'active';
  const pair = rows => Array.isArray(rows) && rows.length === 2 &&
    [0, 1].every(i => Object.hasOwn(rows, i));
  const distinctRoutes = routes => routes.every(validRoute) &&
    routes[0].project_id !== routes[1].project_id && routes[0].object_name !== routes[1].object_name;
  if (![before, observations, firstRoutes, lastRoutes].every(pair) ||
      !distinctRoutes(firstRoutes) || !distinctRoutes(lastRoutes) ||
      observations.some(item => item?.status !== 'fulfilled') ||
      before.some(row => typeof row?.registry?.schemaDigest !== 'string' || !row.registry.schemaDigest) ||
      observations.some(item => typeof item.value?.registry?.schemaDigest !== 'string' || !item.value.registry.schemaDigest))
    return { complete: false };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  return { complete: true, schemaUnchanged: before.every((row, i) => row.registry.schemaDigest === observations[i].value.registry.schemaDigest),
    routesUnchanged: firstRoutes.every((route, i) => same(route, lastRoutes[i])) };
}

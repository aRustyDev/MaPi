import { fixtures } from '../keto-sqlite-do/machine-staging/scope.js';
// Inputs are indices only; IDs always come from the trusted disposable config.
export function authorityScope(enabled, configured, input) {
  if (enabled !== '1' || !input || Object.keys(input).join(',') !== 'fixture' || ![0, 1].includes(input.fixture)) return null;
  const scopes = fixtures(configured);
  if (!scopes || scopes.length !== 2 || ['projectId', 'tenantId', 'principalId'].some(field => scopes[0][field] === scopes[1][field])) return null;
  const scope = scopes[input.fixture];
  return { project: scope.projectId, graph: JSON.stringify([scope.tenantId, scope.projectId]) };
}

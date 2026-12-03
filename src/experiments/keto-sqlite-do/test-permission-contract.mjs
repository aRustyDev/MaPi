import assert from 'node:assert/strict';
import { action, permissionCases, principal, resource, scope } from './permission-fixtures.mjs';

// A test double illustrates the portable interface; it is not a hosted adapter.
function backend() {
  let grants = [];
  return {
    setGrants(value) { grants = value; },
    async check(input) {
      if (input.unavailable) return 'unavailable';
      if (!['read', 'write'].includes(input.action)) return 'unsupported';
      return grants.some((grant) => grant.tenant === input.scope.tenant && grant.project === input.scope.project && input.principal === principal && input.resource === resource && input.action === action) ? 'allow' : 'deny';
    },
    async revoke() { grants = []; },
  };
}
const adapter = backend();
for (const fixture of permissionCases) {
  adapter.setGrants(fixture.grants);
  const result = await adapter.check(fixture);
  assert.equal(result, fixture.outcome, fixture.name);
  assert.equal(result === 'allow', fixture.outcome === 'allow', `${fixture.name}: fail closed`);
}
adapter.setGrants([scope]);
assert.equal(await adapter.check({ scope, principal, resource, action }), 'allow');
await adapter.revoke();
assert.equal(await adapter.check({ scope, principal, resource, action }), 'deny', 'first check after acknowledged revocation');
console.log('Portable permission fixtures passed against the test double.');

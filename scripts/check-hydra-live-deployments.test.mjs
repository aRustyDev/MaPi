import test from 'node:test';
import assert from 'node:assert/strict';
import { checkDeployments, verifyCurrentDeployment } from './check-hydra-live-deployments.mjs';

const deployment = '11111111-1111-4111-8111-111111111111', version = '22222222-2222-4222-8222-222222222222';
const valid = () => ({ success: true, result: { deployments: [{ id: deployment, strategy: 'percentage', versions: [{ version_id: version, percentage: 100 }] }] } });
test('accepts only the requested current deployment at 100 percent', () => {
  assert.equal(verifyCurrentDeployment(valid(), deployment, version).trafficPercent, 100);
  for (const change of [x => { x.result.deployments[0].id = version; }, x => { x.result.deployments[0].versions[0].percentage = 50; },
    x => { x.result.deployments[0].versions.push({ version_id: deployment, percentage: 50 }); }, x => { x.result.deployments.unshift({ id: version }); }]) {
    const data = valid(); change(data); assert.throws(() => verifyCurrentDeployment(data, deployment, version));
  }
});
test('checks both workers and emits only hashed deployment identifiers', async () => {
  const selections = ['app-staging', 'issuer-staging'].map(worker => ({ worker, deployment, version }));
  const result = await checkDeployments({ account: 'a'.repeat(32), token: 'synthetic-token', selections,
    fetchPage: async (_, options) => { assert.equal(options.redirect, 'error'); return new Response(JSON.stringify(valid())); } });
  assert.equal(result.deployments.length, 2);
  assert.doesNotMatch(JSON.stringify(result), /synthetic-token|11111111-1111|22222222-2222/);
  assert.match(result.scope, /bindings/);
  await assert.rejects(checkDeployments({ account: 'a'.repeat(32), token: 'x', selections: [selections[0], selections[0]] }));
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { registryLifetime, durableRegistryInvariants } from './registry-lifetime.mjs';
const initial = ['one','one'], next = ['two','two'];
const stable = {stableStateAndExpectedStarts:true};
const changed = {stableStateAndExpectedStarts:false,registryMismatch:{boot:true}};

test('both observations refer to one registry, without disclosing its markers', () => {
  assert.equal(registryLifetime(initial,initial,[stable,stable]),'same-instance');
  assert.equal(registryLifetime(initial,next,[changed,changed]),'reconstructed');
});
test('a partial pair or disagreeing boot evidence cannot establish continuity', () => {
  for (const bad of [[],['one'],['one','two'],[null,null],['','']]) {
    assert.equal(registryLifetime(initial,bad,[stable,stable]),'incomplete');
  }
  assert.equal(registryLifetime(initial,next,[changed,{observationUnavailable:true}]),'incomplete');
  assert.equal(registryLifetime(initial,next,[changed,stable]),'inconsistent');
  assert.equal(registryLifetime(initial,initial,[changed,changed]),'inconsistent');
  assert.equal(registryLifetime(initial,next,[stable,stable]),'inconsistent');
});

test('sparse observations and contradictory owners cannot prove registry lifetime', () => {
  for (const owners of [null, Array(2), [stable,,], [,changed], [stable,null]]) {
    assert.equal(registryLifetime(initial,initial,owners),'incomplete');
    assert.equal(registryLifetime(initial,next,owners),'incomplete');
  }
  const impossible = {...stable,registryMismatch:{boot:true}};
  assert.equal(registryLifetime(initial,next,[changed,impossible]),'inconsistent');
  assert.equal(registryLifetime(null,next,[changed,changed]),'incomplete');
});

test('durable route and schema comparison remains separate from continuity', () => {
  const route = i => ({ project_id: `private-${i}`, object_name: `owner-${i}`, state: 'active', generation: 1 });
  const routes = [route(0), route(1)];
  const before = [0, 1].map(() => ({ registry: { schemaDigest: 'private-schema' } }));
  const after = before.map(value => ({ status: 'fulfilled', value: structuredClone(value) }));
  assert.deepEqual(durableRegistryInvariants(before, after, routes, structuredClone(routes)),
    { complete: true, schemaUnchanged: true, routesUnchanged: true });
  // A repeated observation of a single project or owner is not a pair.
  for (const field of ['project_id','object_name']) {
    const duplicate = [routes[0],{...routes[1],[field]:routes[0][field]}];
    assert.deepEqual(durableRegistryInvariants(before, after, duplicate, routes), { complete: false });
    assert.deepEqual(durableRegistryInvariants(before, after, routes, duplicate), { complete: false });
  }
  for (const invalid of [null, {}, [null, null], [,after[1]]]) {
    assert.deepEqual(durableRegistryInvariants(before, invalid, routes, routes), { complete: false });
    assert.deepEqual(durableRegistryInvariants(before, after, invalid, routes), { complete: false });
  }
  const changed = structuredClone(routes); changed[0].generation++;
  assert.deepEqual(durableRegistryInvariants(before, after, routes, changed),
    { complete: true, schemaUnchanged: true, routesUnchanged: false });
  after[0].value.registry.schemaDigest = 'other';
  assert.equal(durableRegistryInvariants(before, after, routes, routes).schemaUnchanged, false);
  assert.deepEqual(durableRegistryInvariants(before, [{ status: 'rejected' }, after[1]], routes, routes), { complete: false });
  assert.deepEqual(durableRegistryInvariants(before, after, routes, new Array(2)), { complete: false });
  assert.doesNotMatch(JSON.stringify(durableRegistryInvariants(before, after, routes, changed)), /private|owner/);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { registryLifetime } from './registry-lifetime.mjs';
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

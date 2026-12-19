import assert from 'node:assert/strict';
import {observeAuthority} from './authority-observation.mjs';

const saved = console.log, records = [];
console.log = value => records.push(JSON.parse(value));
try {
  const secret = 'SYNTHETIC_PRIVATE_SENTINEL';
  const allow = {decision: 'allow', project: secret, keyId: secret};
  assert.equal(await observeAuthority(true, 'verifyMachine', async () => allow), allow);
  assert.deepEqual(await observeAuthority(true, 'checkMachineGeneration', async () => ({decision:'deny'})), {decision:'deny'});
  await assert.rejects(observeAuthority(true, 'verifyMachine', async () => {throw Error(secret);}), /SYNTHETIC_PRIVATE_SENTINEL/);
  await observeAuthority(false, 'verifyMachine', async () => ({decision:'allow'}));
  assert.deepEqual(records.map(x => x.outcome), ['allow', 'deny', 'unavailable']);
  assert.deepEqual(records.map(x => x.operation), ['verify', 'generation', 'verify']);
  assert.ok(records.every(x => x.role === 'authority' && Number.isFinite(x.duration_ms) && x.duration_ms >= 0));
  assert.ok(!JSON.stringify(records).includes(secret));
  // Simulated boundary only: a held generation is checked again after revoke;
  // a separate healthy neighbor remains usable and recovery issues a new one.
  const active = new Map([['held', 'one'], ['neighbor', 'one']]);
  const check = (name, generation) => observeAuthority(true, 'checkMachineGeneration', async () => ({decision: active.get(name) === generation ? 'allow' : 'deny'}));
  assert.equal((await check('held', 'one')).decision, 'allow');
  active.delete('held');
  assert.equal((await check('held', 'one')).decision, 'deny');
  assert.equal((await check('neighbor', 'one')).decision, 'allow');
  active.set('held', 'two');
  assert.equal((await check('held', 'one')).decision, 'deny');
  assert.equal((await check('held', 'two')).decision, 'allow');
  console.log = () => { throw Error('sink failed'); };
  assert.deepEqual(await observeAuthority(true, 'verifyMachine', async () => ({decision:'deny'})), {decision:'deny'});
} finally { console.log = saved; }
console.log('Bounded authority observation checks passed.');
